import { chatWithAI } from './gemini';

export type AnalysisEngine = 'gemini' | 'deepseek';

export const generateReconPlan = async (target: string) => {
  const prompt = `Generate a professional reconnaissance plan for the target: ${target}. 
  Include specific terminal commands (nmap, gobuster, nikto, etc.) that should be run.
  Format the response as a clear, step-by-step instruction list.
  Be technical and precise.`;
  
  return await chatWithAI(prompt);
};

export const runLiveWebRecon = async (target: string) => {
  try {
    const response = await fetch('/api/recon/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    });
    const data = await response.json();
    return data.logs || [`[-] Failed to perform live recon: ${data.error || 'Unknown error'}`];
  } catch (error: any) {
    return [`[-] Network error during live recon: ${error.message}`];
  }
};

export const generateReconReport = async (target: string, scanLogs: string[], engine: AnalysisEngine = 'gemini') => {
  const prompt = `Based on the following scan logs for target ${target}, generate a professional security reconnaissance report.
  
  Logs:
  ${scanLogs.join('\n')}
  
  The report MUST include:
  1. Executive Summary: High-level overview of the target's security posture.
  2. Tool Inventory: List every tool detected in the logs (e.g., Nmap, Gobuster), including their specific version numbers found in the output.
  3. Detailed Findings: 
     - Enumerate all open ports and the services running on them.
     - List discovered web directories, their HTTP status codes, and sizes.
  4. Potential Vulnerabilities: Identify risks based on the discovered services (e.g., SSH version, exposed admin panels).
  5. Recommended Next Steps: Specific actions for further exploitation or remediation.
  
  Format the report using professional Markdown with clear headings and tables where appropriate.`;
  
  if (engine === 'deepseek') {
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, logs: scanLogs, engine: 'deepseek' }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      return data.text;
    } catch (error: any) {
      console.error('DeepSeek analysis failed:', error);
      return `Error: DeepSeek analysis failed. ${error.message}. Falling back to Gemini...\n\n` + await chatWithAI(prompt);
    }
  }
  
  return await chatWithAI(prompt);
};

export const simulateScanStep = (command: string) => {
  // Simulate different outputs based on the command
  if (command.includes('nmap')) {
    return [
      `Starting Nmap 7.92 ( https://nmap.org ) at ${new Date().toISOString()}`,
      `Nmap scan report for ${command.split(' ').pop()}`,
      `Host is up (0.0021s latency).`,
      `Not shown: 997 closed ports`,
      `PORT     STATE SERVICE  VERSION`,
      `22/tcp   open  ssh      OpenSSH 8.2p1 Ubuntu 4ubuntu0.5 (Ubuntu Linux; protocol 2.0)`,
      `80/tcp   open  http     Apache httpd 2.4.41 ((Ubuntu))`,
      `443/tcp  open  ssl/http Apache httpd 2.4.41 ((Ubuntu))`,
      `8080/tcp open  http-proxy`,
      `Service Info: OS: Linux; CPE: cpe:/o:linux:linux_kernel`,
      `Nmap done: 1 IP address (1 host up) scanned in 4.12 seconds`
    ];
  } else if (command.includes('gobuster')) {
    return [
      `Gobuster v3.1.0`,
      `by OJ Reeves (@TheColonial) & Christian Mehlmauer (@firefart)`,
      `===============================================================`,
      `[+] Url:                     http://${command.split(' ').pop()}`,
      `[+] Method:                  GET`,
      `[+] Threads:                 10`,
      `[+] Wordlist:                /usr/share/wordlists/dirb/common.txt`,
      `===============================================================`,
      `/admin                (Status: 301) [Size: 178] [--&gt; http://target/admin/]`,
      `/login                (Status: 200) [Size: 2456]`,
      `/config               (Status: 403) [Size: 299]`,
      `/phpmyadmin           (Status: 200) [Size: 12450]`,
      `/.env                 (Status: 200) [Size: 450]`,
      `/backup               (Status: 301) [Size: 160]`,
      `===============================================================`
    ];
  } else if (command.includes('nikto')) {
    return [
      `- Nikto v2.1.6`,
      `---------------------------------------------------------------------------`,
      `+ Target IP:          ${command.split(' ').pop()}`,
      `+ Target Hostname:    ${command.split(' ').pop()}`,
      `+ Target Port:        80`,
      `+ Start Time:         ${new Date().toISOString()}`,
      `---------------------------------------------------------------------------`,
      `+ Server: Apache/2.4.41 (Ubuntu)`,
      `+ The anti-clickjacking X-Frame-Options header is not present.`,
      `+ The X-XSS-Protection header is not defined. This header can hint to the user agent to protect against some forms of XSS`,
      `+ The X-Content-Type-Options header is not set. This could allow the user agent to render the content of the site in a different fashion to the MIME type`,
      `+ Apache/2.4.41 appears to be outdated (current is at least 2.4.54).`,
      `+ Allowed HTTP Methods: GET, POST, OPTIONS, HEAD`,
      `+ OSVDB-3092: /admin/: This might be interesting...`,
      `+ OSVDB-3268: /config/: Directory indexing found.`,
      `+ 7535 queries tested, 8 findings`,
      `+ End Time:           ${new Date().toISOString()}`
    ];
  }
  return [`Executing ${command}...`, `Output: Success. No critical errors found.`];
};
