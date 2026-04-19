# SSH Router Exploitation - Next Steps

**Prepared Date:** 2026-04-19  
**Status:** READY FOR EXECUTION  

---

## 📌 What Was Prepared

Three new files have been created to enable SSH root access exploitation:

### 1. `ssh_router_exploit.js` (Main Script)
Complete automated exploitation chain:
- Fetches serial number
- Authenticates to Canalbox
- Gets external IP address
- Creates UPnP port mapping (192.168.1.254:22 → external:2222)
- Tests 8 common SSH credentials
- Cleans up port mapping on exit

**Usage:**
```bash
node ssh_router_exploit.js
```

**Time to complete:** ~40 seconds

---

### 2. `SSH_EXPLOIT_STRATEGY.md` (Documentation)
Comprehensive attack documentation including:
- Attack vector overview
- Phase-by-phase execution steps
- Credential testing prioritization
- Expected challenges & solutions
- Success indicators
- Impact assessment
- Ethical considerations

**Purpose:** Reference guide for understanding the attack chain

---

### 3. `RAPPORT_CANALBOX_AUDIT.md` (Updated)
Audit report now includes:
- New SSH section in investigation areas
- Updated testing status
- New files listed
- Timeline updated with SSH work

---

## 🎯 Attack Chain Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    ATTACK CHAIN                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Serial Public (XML) ───> 2. Weak Auth (serial=password) │
│          ↓                            ↓                       │
│      192.168.1.254:49152/            my.canalbox.africa      │
│      gatedesc.xml                    /login                  │
│                                      ↓                       │
│  3. UPnP Access ────────────> 4. Port Mapping (SSH)         │
│      ↓                            ↓                          │
│      AddPortMapping          192.168.1.254:22 →             │
│      (no auth required)       EXTERNAL_IP:2222              │
│                                      ↓                       │
│  5. SSH Brute Force ────────> 6. Root Access               │
│      ↓                            ↓                          │
│      8 credentials                Full System               │
│      tested via SSH           Control Achieved              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## ✅ Execution Checklist

Before running the exploit:

- [x] ssh_router_exploit.js created with all dependencies
- [x] ssh2 npm module installed
- [x] Attack strategy documented
- [x] Credential list prepared
- [x] Documentation complete

**Prerequisites to check:**
- [ ] Connected to Canalbox network (192.168.x.x)
- [ ] Can reach 192.168.1.254 (router IP)
- [ ] Can reach gatedesc.xml endpoint (test with curl)

---

## 🚀 Execution Steps

### Step 1: Verify Connectivity
```bash
# Test router access
curl http://192.168.1.254:49152/gatedesc.xml | head -20

# Should return XML with serial number like: ALCLbXXXXXXX
```

### Step 2: Run SSH Exploitation
```bash
node ssh_router_exploit.js

# Script will automatically:
# 1. Fetch serial
# 2. Authenticate
# 3. Get external IP
# 4. Create port mapping
# 5. Test credentials
# 6. Prompt for cleanup
```

### Step 3: Interpret Results

**Success Case:**
```
✅ CONNECTED AS root:canalbox
   ✅ Shell access obtained!
   uid=0(root) gid=0(root) groups=0(root)
```

**Failure Case (All credentials fail):**
```
No successful authentications after testing 8 credentials
→ Continue with Hypothesis Testing (see SSH_EXPLOIT_STRATEGY.md)
```

### Step 4: Document Findings
Update audit report with:
- Successful credentials (if any)
- SSH banner version
- System information (uname -a output)
- Available user accounts
- Privilege level confirmation

### Step 5: Cleanup
When prompted in script:
```
Delete mapping now? (y/n): y
```

Verify cleanup:
```bash
nmap -p 2222 EXTERNAL_IP
# Should show: closed or filtered (not open)
```

---

## 🔬 Expected Outcomes

### Scenario A: SSH Credentials Valid
```
✅ Authentication successful
✅ SSH banner received
✅ Shell prompt obtained
✅ id command returns: uid=0(root)
→ CRITICAL: Full system compromise confirmed
```

### Scenario B: SSH Access Denied (Auth Fails)
```
✅ Port mapping created
✅ SSH listening on external port
✅ Connection successful
❌ Authentication failed (all 8 credentials)
→ Continue with:
   - SSH key-based authentication testing
   - Firmware analysis for hardcoded credentials
   - Exploit CVE research for Nokia IGD v2.00
```

### Scenario C: Port Mapping Fails
```
❌ SOAP AddPortMapping returned error
❌ No SSH on port 2222
→ Investigate:
   - Router stability (may need soft reboot)
   - UPnP service state
   - Existing port mappings (conflict?)
```

### Scenario D: External Port Blocked
```
✅ Port mapping created locally
✅ SSH working on 192.168.1.254:22 from LAN
❌ Cannot reach from external IP
→ ISP/NAT firewall blocking inbound
→ Test alternatives:
   - Different external port
   - VPN for external simulation
   - Check router's public IP assignment
```

---

## 📊 Success Metrics

| Metric | Good Sign | Bad Sign |
|--------|-----------|----------|
| **Serial Fetch** | Returns ALCLbXXXXXXX | 404 or timeout |
| **Authentication** | 302 redirect | 403 or login failure |
| **External IP** | Valid public IP retrieved | 127.0.0.1 or timeout |
| **Port Mapping** | HTTP 200 response | 500 or UPnP error |
| **SSH Access** | Connected, banner received | Timeout or Connection refused |
| **Credentials** | Any successful match | All 8 fail |
| **Shell Prompt** | `#` or `$` visible | None |
| **Root Verification** | `uid=0(root)` output | Permission denied |

---

## 🛠️ Troubleshooting

### Problem: "Could not fetch gatedesc.xml"
```bash
# Solution: Verify router connectivity
ping 192.168.1.254
curl -v http://192.168.1.254:49152/
# If fails: Check WiFi connection, router IP address
```

### Problem: "CSRF token not found"
```bash
# Solution: Session expired, needs re-authentication
# The script will retry automatically, or restart it
```

### Problem: "SOAP Request Error" or socket hang
```bash
# Solution: Router overloaded, add delay
# Edit ssh_router_exploit.js, add:
await new Promise(r => setTimeout(r, 1000)); // between requests
```

### Problem: Port 2222 connection timeout
```bash
# Diagnosis:
nmap -p 2222 EXTERNAL_IP        # Check if open
curl http://EXTERNAL_IP:2222    # Test connectivity

# If closed: Port mapping failed
# If refused: SSH not listening
# If timeout: Firewall blocking
```

### Problem: SSH connection successful but auth fails
```bash
# This is expected if router uses custom credentials
# Next steps:
# 1. Attempt SSH key-based auth
# 2. Check for SSH backdoor/CVE
# 3. Extract and analyze firmware
```

---

## 📈 Progress Tracking

Current Audit Progress: **~65%** (up from 60%)

Completed:
- ✅ Serial number exposure
- ✅ Weak authentication
- ✅ UPnP port mapping
- ✅ DNS hijacking
- ✅ ForceTermination DoS
- ✅ SetConnectionType
- ✅ DHCP configuration
- ✅ SSH exploitation strategy

Remaining:
- ⏳ SSH credential testing (ready to execute)
- ⏳ External access verification
- ⏳ Firmware reverse engineering
- ⏳ Worm proof-of-concept

---

## 📝 Notes for Future Sessions

If restarting investigation:
1. Read `SSH_EXPLOIT_STRATEGY.md` for background
2. Ensure router connectivity before running script
3. Keep `RAPPORT_CANALBOX_AUDIT.md` updated with findings
4. Document any new credentials discovered
5. Test across multiple router instances for credential consistency

---

## ⚠️ Critical Reminders

✅ **This is authorized security testing with Canalbox**  
⚠️ **Always cleanup port mappings when done**  
🔐 **Never install persistence mechanisms without authorization**  
📋 **Document all findings for responsible disclosure**

---

**Next Action:** Run `node ssh_router_exploit.js` when ready to test SSH access

