"""Live regression checks. Run after creating a temporary unassigned auth-session.

SECURITY_AUTHORIZED_STATE must reference an authorized browser storage state in /tmp/browser.
All fixtures are synthetic; sessions, tokens and customer records are never printed.
"""
import asyncio
import os
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

ORIGIN = 'http://localhost:8080'
CLIENT = "const {supabase:s}=await import('/src/integrations/supabase/client.ts');"


async def evaluate(page, body, arg=None):
    return await page.evaluate('async (arg) => {' + CLIENT + body + '}', arg)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        admin = await browser.new_context(storage_state=os.environ['SECURITY_AUTHORIZED_STATE'])
        outsider = await signed_in_context(browser)
        anonymous = await browser.new_context()
        a, o, n = await admin.new_page(), await outsider.new_page(), await anonymous.new_page()
        for page in (a, o, n):
            await page.goto(ORIGIN, wait_until='networkidle')
        assert await evaluate(a, "const {data:{user}}=await s.auth.getUser(); const {data}=await s.rpc('is_supervisor',{_user_id:user.id}); return data;") is True
        assert await evaluate(o, "const {data:{user}}=await s.auth.getUser(); const {data}=await s.from('user_companies').select('company_id').eq('user_id',user.id); return !!user && data.length===0;") is True
        fixtures = await evaluate(a, """
          const {data:{user}}=await s.auth.getUser();
          const {data:c,error:ce}=await s.from('companies').select('id').limit(1).single(); if(ce) throw ce;
          const marker='security-regression-'+crypto.randomUUID();
          const path=c.id+'/'+marker+'.txt';
          const {data:role,error:re}=await s.from('custom_roles').insert({name:marker,created_by:user.id}).select('id').single(); if(re) throw re;
          for(const bucket of ['statement-receipts','credit-documents']) {
            const {error}=await s.storage.from(bucket).upload(path,new Blob(['synthetic-security-fixture'],{type:'text/plain'})); if(error) throw error;
          }
          return {path,roleId:role.id};
        """)
        try:
            assert await evaluate(a, "const {data,error}=await s.from('role_permissions').select('id').limit(1); return !error && data.length>0;") is True
            assert await evaluate(o, "const {data,error}=await s.from('role_permissions').select('id'); return !error && data.length===0;") is True
            print('PASS: permissions visible to administrator, hidden from unrelated user')

            assert await evaluate(a, "const {data,error}=await s.from('custom_roles').select('id').eq('id',arg.roleId); return !error && data.length===1;", fixtures) is True
            assert await evaluate(o, "const {data,error}=await s.from('custom_roles').select('id').eq('id',arg.roleId); return !error && data.length===0;", fixtures) is True
            print('PASS: custom roles restricted to authorized users')

            for page in (o, n):
                assert await evaluate(page, "const {data:{user}}=await s.auth.getUser(); const {error}=await s.from('notifications').insert({user_id:user?.id??crypto.randomUUID(),title:'Synthetic security test',message:'Synthetic security test'}); return error?.code==='42501';") is True
            print('PASS: direct notification insertion denied to signed-in and anonymous callers')

            assert await evaluate(n, "const {error}=await s.from('credit_biometry').select('id').limit(1); return error?.code==='42501';") is True
            assert await evaluate(n, "const {error}=await s.from('credit_biometry').update({status:'pending'}).eq('id',crypto.randomUUID()); return error?.code==='42501';") is True
            print('PASS: anonymous biometry table reads and updates denied')

            for page in (o, n):
                assert await evaluate(page, "const {error}=await s.storage.from('statement-receipts').download(arg.path); return !!error;", fixtures) is True
            assert await evaluate(a, "const {data,error}=await s.storage.from('statement-receipts').createSignedUrl(arg.path,60); return !error && !!data.signedUrl;", fixtures) is True
            print('PASS: receipt reads and signed URLs preserve authorized access only')

            assert await evaluate(o, "const {error}=await s.storage.from('statement-receipts').upload(arg.path,new Blob(['tampered']),{upsert:true}); return !!error;", fixtures) is True
            assert await evaluate(a, "const {data,error}=await s.storage.from('statement-receipts').download(arg.path); return !error && await data.text()==='synthetic-security-fixture';", fixtures) is True
            print('PASS: unauthorized receipt replacement blocked')

            await evaluate(o, "await s.storage.from('statement-receipts').remove([arg.path]);", fixtures)
            assert await evaluate(a, "const {data,error}=await s.storage.from('statement-receipts').download(arg.path); return !error && await data.text()==='synthetic-security-fixture';", fixtures) is True
            print('PASS: unauthorized receipt deletion leaves original intact')

            assert await evaluate(n, "const {error}=await s.storage.from('credit-documents').download(arg.path); return !!error;", fixtures) is True
            assert await evaluate(n, "const {error}=await s.storage.from('credit-documents').createSignedUrl(arg.path,60); return !!error;", fixtures) is True
            print('PASS: anonymous credit document downloads and signed URLs denied')

            assert await evaluate(n, "const {error}=await s.functions.invoke('credit-biometry-analyze',{body:{action:'lookup',token:'invalid-security-test-token'}}); return !!error;") is True
            # Resolve a real link internally without returning its token or identifying data.
            await evaluate(a, """
              const {data,error}=await s.from('credit_biometry').select('public_token,status').limit(1).single();
              if(error||!data) throw new Error('A real biometry link is required for this regression');
              const {data:lookup,error:le}=await s.functions.invoke('credit-biometry-analyze',{body:{action:'lookup',token:data.public_token}});
              if(le || Object.keys(lookup).join(',')!=='status' || lookup.status!==data.status) throw new Error('Invalid public status response');
              sessionStorage.setItem('security-test-biometry-path','/credit/biometry/'+data.public_token);
            """)
            # The status endpoint is intentionally public; use a fresh unsigned page for UI verification.
            path = await a.evaluate("sessionStorage.getItem('security-test-biometry-path')")
            await n.goto(ORIGIN + path, wait_until='networkidle')
            await n.get_by_role('heading', name='Verificação de identidade').or_(n.get_by_role('heading', name='Tudo certo!')).wait_for()
            screenshots = Path('/tmp/browser/security-selected')
            screenshots.mkdir(parents=True, exist_ok=True)
            await n.screenshot(path=str(screenshots / 'public-biometry.png'))
            print('PASS: real public biometry link opens; response contains status only')
        finally:
            await evaluate(a, """
              for(const bucket of ['statement-receipts','credit-documents']) {
                const {error}=await s.storage.from(bucket).remove([arg.path]); if(error) throw error;
                const [folder,file]=arg.path.split('/');
                const {data,error:listError}=await s.storage.from(bucket).list(folder,{search:file});
                if(listError || data.some(item=>item.name===file)) throw new Error('Fixture cleanup failed');
              }
              const {error}=await s.from('custom_roles').delete().eq('id',arg.roleId); if(error) throw error;
              sessionStorage.removeItem('security-test-biometry-path');
            """, fixtures)
            await browser.close()


asyncio.run(main())