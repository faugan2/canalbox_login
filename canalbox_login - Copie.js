const axios = require('axios');
const { wrapper } = require('axios-cookiejar-support');
const tough = require('tough-cookie');
const cheerio = require('cheerio');

const jar = new tough.CookieJar();
const client = wrapper(axios.create({
  jar,
  withCredentials: true,
}));

const BASE_URL = 'https://my.canalbox.africa';



(async () => {
  try {
    // 0. GET SERIAL NUMBER
    

    // 1. GET /
    await client.get(BASE_URL);

    // 2. GET /login (récupérer CSRF)
    const loginPage = await client.get(`${BASE_URL}/login`);

    const $ = cheerio.load(loginPage.data);

    const csrfToken = $('input[name="_csrf_token"]').val();

    console.log('CSRF:', csrfToken);

    // 3. POST /login
    const params = new URLSearchParams();
    params.append('serial', 'ALCLb370d047');
    params.append('_csrf_token', csrfToken);

    const loginResponse = await client.post(`${BASE_URL}/login`, params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      maxRedirects: 0, // pour voir le 302
      validateStatus: status => status < 500
    });

    console.log('Login status:', loginResponse.status);
    console.log('Redirect to:', loginResponse.headers.location);

    // 4. GET /offer
    const offerPage = await client.get(`${BASE_URL}/offer`);

    console.log('Offer status:', offerPage.status);

    const $$$ = cheerio.load(offerPage.data);

    const clean2 = str => str?.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

    const data2 = {};

    $$$('#offer .row').each((i, el) => {
      const label = clean2($(el).find('.highlight').text());
      let value = clean2($(el).find('.col-6').last().text());

      if (!label) return;

      // Cas spécial: statut dans un badge
      if (!value) {
        value = clean2($(el).find('.badge').text());
      }

      data2[label] = value || null;
    });

    console.log(data2);
    //console.log(offerPage.data)

/*
        // 5. GET /config/wifi (récupérer token)
    const wifiPage = await client.get(`${BASE_URL}/config/wifi`);

    const $$ = cheerio.load(wifiPage.data);

    // adapter si le champ a un nom différent
    const wifiToken = $$('input[name="dual_wifi[_token]"]').val();

    console.log('WiFi token:', wifiToken);

    // 6. POST /config/wifi
    const wifiParams = new URLSearchParams();

    wifiParams.append('dual_wifi[ssid]', 'test123');
    wifiParams.append('dual_wifi[passphrase]', 'test12345678');
    wifiParams.append('dual_wifi[two][channel]', '3');
    wifiParams.append('dual_wifi[two][power]', '100');
    wifiParams.append('dual_wifi[_token]', wifiToken);

    const wifiResponse = await client.post(
      `${BASE_URL}/config/wifi`,
      wifiParams,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest'
        }
      }
    );

    console.log('WiFi change status:', wifiResponse.status);
    console.log('Response:', wifiResponse.data);

    

   */


    const lanPage = await client.get(`${BASE_URL}/config/lan4`);
const $$$$$ = cheerio.load(lanPage.data);

const data_lan = {
  dhcpStart: $$$$$('#lan4_dhcp_start').val(),
  dhcpEnd: $$$$$('#lan4_dhcp_end').val(),
  dns1: $$$$$('#lan4_dhcp_dns1').val() || null,
  dns2: $$$$$('#lan4_dhcp_dns2').val() || null,
  dhcpEnabled: $$$$$('#lan4_dhcp_enable').is(':checked')
};

console.log(data_lan);


  const infoPage = await client.get(`${BASE_URL}/info`);
  const $$ = cheerio.load(infoPage.data);

  const clean = str => str?.replace(/\u00A0/g, ' ').trim();

  const data = {};

  $$('#info .row.mb-3').each((i, el) => {
    const label = clean($(el).find('.highlight').text());
    const value = clean($(el).find('.col-6').last().text());

    if (!label) return;

    data[label] = value || null;
  });

  console.log(data);


  
  

  } catch (err) {
    console.error(err.message);
  }
})();