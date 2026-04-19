const axios = require('axios');
const cheerio = require('cheerio');

const ROUTER_IP = '192.168.1.254';
const ROUTER_PORT = '49152';
const UPNP_BASE = `http://${ROUTER_IP}:${ROUTER_PORT}`;

// Helper: SOAP request
async function soapRequest(action, service, params = '') {
  try {
    const namespace = service === 'WANIPConn'
      ? 'urn:schemas-upnp-org:service:WANIPConnection:2'
      : service === 'LANHost'
      ? 'urn:schemas-upnp-org:service:LANHostConfigManagement:1'
      : service === 'WANIPv6FwCtrl'
      ? 'urn:schemas-upnp-org:service:WANIPv6FirewallControl:1'
      : 'urn:schemas-upnp-org:service:WANCommonInterfaceConfig:1';

    const endpoint = service === 'WANIPConn'
      ? '/upnp/control/WANIPConn1'
      : service === 'LANHost'
      ? '/upnp/control/LANHostConfig1'
      : service === 'WANIPv6FwCtrl'
      ? '/upnp/control/WANIPv6FwCtrl1'
      : '/upnp/control/WANCommonIFC1';

    const soapBody = `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">
  <s:Body>
    <u:${action} xmlns:u="${namespace}">
      ${params}
    </u:${action}>
  </s:Body>
</s:Envelope>`;

    const response = await axios.post(
      `${UPNP_BASE}${endpoint}`,
      soapBody,
      {
        headers: {
          'Content-Type': 'text/xml; charset="utf-8"',
          'SOAPACTION': `"${namespace}#${action}"`
        },
        validateStatus: () => true,
        timeout: 5000
      }
    );

    return response;
  } catch (err) {
    console.error('❌ SOAP Request Error:', err.message);
    return null;
  }
}

// ==================== WAN INFO ====================

exports.getWANInfo = async function() {
  console.log('\n🌐 Fetching WAN Information...\n');

  // Get Connection Type Info
  let response = await soapRequest('GetConnectionTypeInfo', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Connection Type:', $('NewConnectionType').text());
    console.log('  Possible Types:', $('NewPossibleConnectionTypes').text());
  }

  // Get Common Link Properties
  response = await soapRequest('GetCommonLinkProperties', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  WAN Access Type:', $('NewWANAccessType').text());
    console.log('  Upstream Max:', $('NewLayer1UpstreamMaxBitRate').text(), 'bps');
    console.log('  Downstream Max:', $('NewLayer1DownstreamMaxBitRate').text(), 'bps');
    console.log('  Physical Link Status:', $('NewPhysicalLinkStatus').text());
  }

  // Get NAT/RSIP Status
  response = await soapRequest('GetNATRSIPStatus', 'WANIPConn');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  NAT Enabled:', $('NewNATEnabled').text());
    console.log('  RSIP Available:', $('NewRSIPAvailable').text());
  }

  // Get External IP
  response = await soapRequest('GetExternalIPAddress', 'WANIPConn');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const ip = $('NewExternalIPAddress').text();
    console.log('  🌍 External IP:', ip);
  }

  // Get Status Info
  response = await soapRequest('GetStatusInfo', 'WANIPConn');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Connection Status:', $('NewConnectionStatus').text());
    console.log('  Last Error:', $('NewLastConnectionError').text());
    console.log('  Uptime:', $('NewUptime').text(), 'seconds');
  }

  // Get Disconnect Times
  response = await soapRequest('GetAutoDisconnectTime', 'WANIPConn');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Auto Disconnect Time:', $('NewAutoDisconnectTime').text());
  }

  response = await soapRequest('GetIdleDisconnectTime', 'WANIPConn');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Idle Disconnect Time:', $('NewIdleDisconnectTime').text());
  }
};

// ==================== LAN INFO ====================

exports.getLANInfo = async function() {
  console.log('\n🏠 Fetching LAN Information...\n');

  let response = await soapRequest('GetDHCPServerConfigurable', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  DHCP Configurable:', $('NewDHCPServerConfigurable').text());
  }

  response = await soapRequest('GetDHCPRelay', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  DHCP Relay:', $('NewDHCPRelay').text());
  }

  response = await soapRequest('GetSubnetMask', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Subnet Mask:', $('NewSubnetMask').text());
  }

  response = await soapRequest('GetIPRoutersList', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  IP Routers:', $('NewIPRouters').text());
  }

  response = await soapRequest('GetDomainName', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Domain Name:', $('NewDomainName').text());
  }

  response = await soapRequest('GetAddressRange', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  DHCP Range:', $('NewMinAddress').text(), '-', $('NewMaxAddress').text());
  }

  response = await soapRequest('GetDNSServers', 'LANHost');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  📡 DNS Servers:', $('NewDNSServers').text());
  }
};

// ==================== TRAFFIC STATS ====================

exports.getTrafficStats = async function() {
  console.log('\n📊 Fetching Traffic Statistics...\n');

  let response = await soapRequest('GetTotalBytesSent', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Total Bytes Sent:', $('NewTotalBytesSent').text());
  }

  response = await soapRequest('GetTotalBytesReceived', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Total Bytes Received:', $('NewTotalBytesReceived').text());
  }

  response = await soapRequest('GetTotalPacketsSent', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Total Packets Sent:', $('NewTotalPacketsSent').text());
  }

  response = await soapRequest('GetTotalPacketsReceived', 'WANCommon');
  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Total Packets Received:', $('NewTotalPacketsReceived').text());
  }
};

// ==================== CONNECTION CONTROL (DANGEROUS) ====================

exports.setConnectionType = async function(newType) {
  console.log(`\n⚠️  Setting Connection Type to: ${newType}`);

  const params = `<NewConnectionType>${newType}</NewConnectionType>`;
  const response = await soapRequest('SetConnectionType', 'WANIPConn', params);

  if (response?.status === 200) {
    console.log('✅ Connection Type Changed!');
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.requestConnection = async function() {
  console.log('\n⚠️  Requesting Connection (reconnect)...');

  const response = await soapRequest('RequestConnection', 'WANIPConn');

  if (response?.status === 200) {
    console.log('✅ Connection Requested!');
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.forceTermination = async function() {
  console.log('\n🔴 FORCING INTERNET TERMINATION...');

  const response = await soapRequest('ForceTermination', 'WANIPConn');

  if (response?.status === 200) {
    console.log('✅ Connection Terminated! (Internet is DOWN)');
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

// ==================== PORT MAPPING ADVANCED ====================

exports.deletePortMappingRange = async function(startPort, endPort, protocol) {
  console.log(`\n🗑️  Deleting Port Range ${startPort}-${endPort}...`);

  const params = `<NewStartPort>${startPort}</NewStartPort>
    <NewEndPort>${endPort}</NewEndPort>
    <NewProtocol>${protocol}</NewProtocol>
    <NewManage>1</NewManage>`;

  const response = await soapRequest('DeletePortMappingRange', 'WANIPConn', params);

  if (response?.status === 200) {
    console.log(`✅ Deleted ports ${startPort}-${endPort}!`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.addAnyPortMapping = async function(extPort, intPort, intClient, protocol, desc) {
  console.log(`\n📌 Adding Port Mapping (auto-assign)...`);

  const params = `<NewRemoteHost></NewRemoteHost>
    <NewExternalPort>${extPort}</NewExternalPort>
    <NewProtocol>${protocol}</NewProtocol>
    <NewInternalPort>${intPort}</NewInternalPort>
    <NewInternalClient>${intClient}</NewInternalClient>
    <NewEnabled>1</NewEnabled>
    <NewPortMappingDescription>${desc}</NewPortMappingDescription>
    <NewLeaseDuration>0</NewLeaseDuration>`;

  const response = await soapRequest('AddAnyPortMapping', 'WANIPConn', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const reservedPort = $('NewReservedPort').text();
    console.log(`✅ Added! Reserved Port: ${reservedPort}`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.listAllPortMappings = async function(startPort, endPort, protocol) {
  console.log(`\n📋 Listing Port Mappings (${startPort}-${endPort}, ${protocol})...`);

  const params = `<NewStartPort>${startPort}</NewStartPort>
    <NewEndPort>${endPort}</NewEndPort>
    <NewProtocol>${protocol}</NewProtocol>
    <NewManage>1</NewManage>
    <NewNumberOfPorts>100</NewNumberOfPorts>`;

  const response = await soapRequest('GetListOfPortMappings', 'WANIPConn', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const listing = $('NewPortListing').text();
    console.log('Mappings:');
    console.log(listing.substring(0, 500));
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.getSpecificPortMapping = async function(extPort, protocol, remoteHost = '') {
  console.log(`\n🔍 Getting Port Mapping ${extPort}/${protocol}...`);

  const params = `<NewRemoteHost>${remoteHost}</NewRemoteHost>
    <NewExternalPort>${extPort}</NewExternalPort>
    <NewProtocol>${protocol}</NewProtocol>`;

  const response = await soapRequest('GetSpecificPortMappingEntry', 'WANIPConn', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Internal Port:', $('NewInternalPort').text());
    console.log('  Internal Client:', $('NewInternalClient').text());
    console.log('  Description:', $('NewPortMappingDescription').text());
  } else {
    console.log('❌ Not found or failed:', response?.status);
  }
};

// ==================== IPv6 FIREWALL PINHOLES ====================

exports.getFirewallStatus = async function() {
  console.log('\n🔥 Fetching IPv6 Firewall Status...\n');

  const response = await soapRequest('GetFirewallStatus', 'WANIPv6FwCtrl');

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    console.log('  Firewall Enabled:', $('FirewallEnabled').text());
    console.log('  Inbound Pinhole Allowed:', $('InboundPinholeAllowed').text());
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.addPinhole = async function(remoteHost, remotePort, internalClient, internalPort, protocol, leaseTime) {
  console.log(`\n📌 Adding IPv6 Pinhole...\n`);
  console.log(`  Remote Host: ${remoteHost}:${remotePort}`);
  console.log(`  Internal Client: ${internalClient}:${internalPort}`);
  console.log(`  Protocol: ${protocol}`);
  console.log(`  Lease Time: ${leaseTime}s`);

  const params = `<RemoteHost>${remoteHost}</RemoteHost>
    <RemotePort>${remotePort}</RemotePort>
    <InternalClient>${internalClient}</InternalClient>
    <InternalPort>${internalPort}</InternalPort>
    <Protocol>${protocol}</Protocol>
    <LeaseTime>${leaseTime}</LeaseTime>`;

  const response = await soapRequest('AddPinhole', 'WANIPv6FwCtrl', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const uniqueID = $('UniqueID').text();
    console.log(`✅ Pinhole Added! ID: ${uniqueID}`);
    console.log(`⚠️  WARNING: IPv6 Pinhole created for ${leaseTime} seconds!`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.deletePinhole = async function(uniqueID) {
  console.log(`\n🗑️  Deleting IPv6 Pinhole ${uniqueID}...`);

  const params = `<UniqueID>${uniqueID}</UniqueID>`;

  const response = await soapRequest('DeletePinhole', 'WANIPv6FwCtrl', params);

  if (response?.status === 200) {
    console.log(`✅ Pinhole ${uniqueID} Deleted!`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.updatePinhole = async function(uniqueID, newLeaseTime) {
  console.log(`\n📌 Updating IPv6 Pinhole ${uniqueID}...`);
  console.log(`  New Lease Time: ${newLeaseTime}s`);

  const params = `<UniqueID>${uniqueID}</UniqueID>
    <NewLeaseTime>${newLeaseTime}</NewLeaseTime>`;

  const response = await soapRequest('UpdatePinhole', 'WANIPv6FwCtrl', params);

  if (response?.status === 200) {
    console.log(`✅ Pinhole ${uniqueID} Updated!`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.getPinholePackets = async function(uniqueID) {
  console.log(`\n📊 Getting IPv6 Pinhole Packets (ID: ${uniqueID})...`);

  const params = `<UniqueID>${uniqueID}</UniqueID>`;

  const response = await soapRequest('GetPinholePackets', 'WANIPv6FwCtrl', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const packets = $('PinholePackets').text();
    console.log(`  Packets Passed: ${packets}`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};

exports.getOutboundPinholeTimeout = async function(remoteHost, remotePort, internalClient, internalPort, protocol) {
  console.log(`\n⏱️  Getting Outbound Pinhole Timeout...\n`);

  const params = `<RemoteHost>${remoteHost}</RemoteHost>
    <RemotePort>${remotePort}</RemotePort>
    <InternalClient>${internalClient}</InternalClient>
    <InternalPort>${internalPort}</InternalPort>
    <Protocol>${protocol}</Protocol>`;

  const response = await soapRequest('GetOutboundPinholeTimeout', 'WANIPv6FwCtrl', params);

  if (response?.status === 200) {
    const $ = cheerio.load(response.data, { xmlMode: true });
    const timeout = $('OutboundPinholeTimeout').text();
    console.log(`  Timeout: ${timeout}s`);
  } else {
    console.log('❌ Failed:', response?.status);
  }
};
