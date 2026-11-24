const mysql = require('mysql2/promise');

const COMPANY_ID = 3;

const statesAndCities = {
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Aurangabad"],
  "Delhi": ["New Delhi", "North Delhi", "South Delhi", "Dwarka"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Noida", "Agra", "Varanasi", "Ghaziabad"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Khammam"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Asansol", "Siliguri"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam"],
  "Punjab": ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda"],
  "Haryana": ["Gurugram", "Faridabad", "Panipat", "Ambala", "Rohtak"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur", "Gwalior", "Ujjain"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"],
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Berhampur"]
};

async function seed() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  console.log("Seeding states and cities for company", COMPANY_ID);

  for (const [stateName, cities] of Object.entries(statesAndCities)) {
    // Check if state exists
    const [existingState] = await connection.query(
      'SELECT id FROM company_states WHERE company_id = ? AND state_name = ?',
      [COMPANY_ID, stateName]
    );

    let stateId;
    if (existingState.length > 0) {
      stateId = existingState[0].id;
    } else {
      const [res] = await connection.query(
        'INSERT INTO company_states (company_id, state_name, is_active) VALUES (?, ?, 1)',
        [COMPANY_ID, stateName]
      );
      stateId = res.insertId;
      console.log(`Inserted state: ${stateName} (ID: ${stateId})`);
    }

    // Insert cities
    for (const cityName of cities) {
      const [existingCity] = await connection.query(
        'SELECT id FROM company_cities WHERE company_id = ? AND state_id = ? AND city_name = ?',
        [COMPANY_ID, stateId, cityName]
      );

      if (existingCity.length === 0) {
        await connection.query(
          'INSERT INTO company_cities (company_id, state_id, city_name, is_active) VALUES (?, ?, ?, 1)',
          [COMPANY_ID, stateId, cityName]
        );
        console.log(`  Inserted city: ${cityName}`);
      }
    }
  }

  console.log("Seeding complete!");
  await connection.end();
}

seed().catch(console.error);
