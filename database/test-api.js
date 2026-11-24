async function test() {
  try {
    const getRes = await fetch('http://localhost:5000/api/companies/1/commerce-config');
    const getData = await getRes.json();
    console.log("Get status:", getRes.status);
    
    let cfg = getData.data || {};
    cfg.invManagement = true;
    cfg.ordPartialDispatch = false;

    const res = await fetch('http://localhost:5000/api/companies/1/commerce-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg)
    });
    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Data:", text);
  } catch(e) {
    console.error(e);
  }
}
test();
