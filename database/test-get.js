async function test() {
  try {
    const getRes = await fetch('http://localhost:5000/api/companies/1/commerce-config');
    console.log("Get status:", getRes.status);
    const text = await getRes.text();
    console.log("Text:", text);
  } catch(e) {
    console.error(e);
  }
}
test();
