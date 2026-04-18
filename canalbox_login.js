const axios = require('axios');
const { wrapper } = require('axios-cookiejar-support');
const tough = require('tough-cookie');
const cheerio = require('cheerio');
const prompt = require('prompt-sync')();

const jar = new tough.CookieJar();
const client = wrapper(axios.create({
  jar,
  withCredentials: true,
}));

const BASE_URL = 'https://my.canalbox.africa';
let SERIAL = null;  // Will be fetched dynamically

// ==================== FONCTIONS ====================

// 0. GET SERIAL NUMBER FROM GATEDESC.XML
async function getSerialNumber() {
  try {
    console.log('\n🔍 Fetching device serial number...');

    const urls = [
      'http://192.168.1.254:49152/gatedesc.xml',
      'http://192.168.1.254:49153/gatedesc.xml'
    ];

    let gateDescXml = null;

    // Try both URLs
    for (const url of urls) {
      try {
        console.log(`   Trying ${url}...`);
        const response = await axios.get(url, { timeout: 5000 });
        gateDescXml = response.data;
        console.log(`   ✅ Found at ${url}`);
        break;
      } catch (err) {
        console.log(`   ❌ Failed at ${url}`);
        continue;
      }
    }

    if (!gateDescXml) {
      console.log('❌ Could not fetch gatedesc.xml from either URL');
      console.log('❌ Please make sure you are connected to the device network (192.168.x.x)');
      return null;
    }

    // Parse XML to extract serialNumber
    const $ = cheerio.load(gateDescXml, { xmlMode: true });
    const serialNumber = $('serialNumber').first().text().trim();

    if (!serialNumber) {
      console.log('❌ Serial number not found in XML');
      return null;
    }

    console.log(`✅ Device Serial Number: ${serialNumber}\n`);
    return serialNumber;

  } catch (err) {
    console.error('❌ Error fetching serial number:', err.message);
    return null;
  }
}

// 1. LOGIN
async function login() {
  try {
    if (!SERIAL) {
      console.log('❌ Serial number not set. Please fetch it first.');
      return;
    }

    console.log('\n📝 Logging in to Canalbox...');
    console.log(`   Using Serial: ${SERIAL}`);

    // GET /
    await client.get(BASE_URL);

    // GET /login
    const loginPage = await client.get(`${BASE_URL}/login`);
    const $ = cheerio.load(loginPage.data);
    const csrfToken = $('input[name="_csrf_token"]').val();

    if (!csrfToken) {
      console.log('❌ CSRF token not found');
      return;
    }

    // POST /login
    const params = new URLSearchParams();
    params.append('serial', SERIAL);
    params.append('_csrf_token', csrfToken);

    const loginResponse = await client.post(`${BASE_URL}/login`, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      maxRedirects: 0,
      validateStatus: status => status < 500
    });

    console.log('✅ Login Status:', loginResponse.status);
    if (loginResponse.headers.location) {
      console.log('📍 Redirect to:', loginResponse.headers.location);
    }
  } catch (err) {
    console.error('❌ Login error:', err.message);
  }
}

// 2. GET DEVICE INFO
async function getDeviceInfo() {
  try {
    console.log('\n📊 Fetching device info...');

    const infoPage = await client.get(`${BASE_URL}/info`);
    const $ = cheerio.load(infoPage.data);

    const clean = str => str?.replace(/\u00A0/g, ' ').trim();
    const data = {};

    $('#info .row.mb-3').each((i, el) => {
      const label = clean($(el).find('.highlight').text());
      const value = clean($(el).find('.col-6').last().text());

      if (!label) return;
      data[label] = value || null;
    });

    console.log('\n✅ Device Information:');
    console.table(data);
  } catch (err) {
    console.error('❌ Error fetching device info:', err.message);
  }
}

// 3. GET OFFERS/PLANS
async function getOffers() {
  try {
    console.log('\n🎁 Fetching offers and plans...');

    const offerPage = await client.get(`${BASE_URL}/offer`);
    const $ = cheerio.load(offerPage.data);

    const clean = str => str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
    const data = {};

    $('#offer .row').each((i, el) => {
      const label = clean($(el).find('.highlight').text());
      let value = clean($(el).find('.col-6').last().text());

      if (!label) return;

      // Special case: status in badge
      if (!value) {
        value = clean($(el).find('.badge').text());
      }

      data[label] = value || null;
    });

    console.log('\n✅ Offers:');
    console.table(data);
  } catch (err) {
    console.error('❌ Error fetching offers:', err.message);
  }
}

// 4. GET LAN CONFIG
async function getLanConfig() {
  try {
    console.log('\n🌐 Fetching LAN configuration...');

    const lanPage = await client.get(`${BASE_URL}/config/lan4`);
    const $ = cheerio.load(lanPage.data);

    const data_lan = {
      dhcpStart: $('#lan4_dhcp_start').val(),
      dhcpEnd: $('#lan4_dhcp_end').val(),
      dns1: $('#lan4_dhcp_dns1').val() || null,
      dns2: $('#lan4_dhcp_dns2').val() || null,
      dhcpEnabled: $('#lan4_dhcp_enable').is(':checked')
    };

    console.log('\n✅ LAN Configuration:');
    console.table(data_lan);
  } catch (err) {
    console.error('❌ Error fetching LAN config:', err.message);
  }
}

// 5. GET WIFI CONFIG
async function getWifiConfig() {
  try {
    console.log('\n📡 Fetching WiFi configuration...');

    const wifiPage = await client.get(`${BASE_URL}/config/wifi`);
    const $ = cheerio.load(wifiPage.data);

    const wifiData = {
      ssid1: $('#dual_wifi_ssid').val() || null,
      passphrase1: $('#dual_wifi_passphrase').val() ? '••••••••' : null,
      channel1: $('#dual_wifi_one_channel').val() || null,
      power1: $('#dual_wifi_one_power').val() || null,
    };

    console.log('\n✅ WiFi Configuration:');
    console.table(wifiData);
  } catch (err) {
    console.error('❌ Error fetching WiFi config:', err.message);
  }
}

// 6. UPDATE WIFI CONFIG
async function updateWifiConfig() {
  try {
    console.log('\n📡 Updating WiFi configuration...');

    const ssid = prompt('New SSID: ');
    const passphrase = prompt('New Passphrase: ');
    const channel = prompt('Channel (1-13): ') || '3';
    const power = prompt('Power (0-100): ') || '100';

    if (!ssid || !passphrase) {
      console.log('❌ SSID and passphrase are required');
      return;
    }

    // Get WiFi token
    const wifiPage = await client.get(`${BASE_URL}/config/wifi`);
    const $ = cheerio.load(wifiPage.data);
    const wifiToken = $('input[name="dual_wifi[_token]"]').val();

    if (!wifiToken) {
      console.log('❌ WiFi token not found');
      return;
    }

    // POST update
    const wifiParams = new URLSearchParams();
    wifiParams.append('dual_wifi[ssid]', ssid);
    wifiParams.append('dual_wifi[passphrase]', passphrase);
    wifiParams.append('dual_wifi[two][channel]', channel);
    wifiParams.append('dual_wifi[two][power]', power);
    wifiParams.append('dual_wifi[_token]', wifiToken);

    const wifiResponse = await client.post(`${BASE_URL}/config/wifi`, wifiParams, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest'
      }
    });

    console.log('✅ WiFi update status:', wifiResponse.status);
  } catch (err) {
    console.error('❌ Error updating WiFi:', err.message);
  }
}

// ==================== MENU ====================

function showMenu() {
  console.clear();
  console.log('\n╔════════════════════════════════════╗');
  console.log('║   🔧 Canalbox Management Tool      ║');
  console.log('╚════════════════════════════════════╝\n');

  const serialStatus = SERIAL ? `✅ ${SERIAL}` : '❌ Not fetched';
  console.log(`📱 Serial Number: ${serialStatus}\n`);

  console.log('0️⃣  Fetch Device Serial Number');
  console.log('1️⃣  Login to Canalbox');
  console.log('2️⃣  Get Device Info');
  console.log('3️⃣  Get Offers/Plans');
  console.log('4️⃣  Get LAN Configuration');
  console.log('5️⃣  Get WiFi Configuration');
  console.log('6️⃣  Update WiFi Configuration');
  console.log('7️⃣  Exit\n');
}

async function main() {
  let running = true;

  while (running) {
    showMenu();
    const choice = prompt('Choose action (0-7): ').trim();

    switch (choice) {
      case '0':
        SERIAL = await getSerialNumber();
        break;
      case '1':
        await login();
        break;
      case '2':
        await getDeviceInfo();
        break;
      case '3':
        await getOffers();
        break;
      case '4':
        await getLanConfig();
        break;
      case '5':
        await getWifiConfig();
        break;
      case '6':
        await updateWifiConfig();
        break;
      case '7':
        console.log('\n👋 Goodbye!\n');
        running = false;
        break;
      default:
        console.log('❌ Invalid choice. Please try again.');
    }

    if (running) {
      prompt('Press Enter to continue...');
    }
  }

  process.exit(0);
}

// ==================== START ====================

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});