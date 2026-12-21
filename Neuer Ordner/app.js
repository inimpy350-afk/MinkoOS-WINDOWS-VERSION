(() => {
  "strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));

  const MinkoCore = {
    storageKey: "minko-os-v1",
    state: {
      setupComplete: false, profile: {name:"Alex", device:"MINKO-PC", role:"Administrator"},
      theme:"dark", accent:"#6c63ff", font:"Inter", fontSize:16, brightness:100, volume:65,
      wifi:true, bluetooth:false, dnd:false, notifications:[], recent:[], windows:[],
      files:[{id:"welcome",name:"Willkommen.txt",type:"file",content:"Willkommen bei MINKO OS"}],
      tasks:[{id:"task1",text:"MINKO OS erkunden",done:false}],
      notes:"Meine erste MINKO-Notiz.", installed:["Browser","Taschenrechner","Dateimanager","Einstellungen","Terminal","Systemmonitor","App-Store","Notizen","Kalender","Musikplayer","Wetter","Kontakt","Aufgaben","Dashboard"],
      featureStatus:{}
    },
    load() {
      try {
        const saved = JSON.parse(localStorage.getItem(this.storageKey));
        if (saved) this.state = { ...this.state, ...saved };
      } catch (e) { this.log("Laden der Einstellungen fehlgeschlagen"); }
    },
    save() { try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch (e) { this.log("Speichern fehlgeschlagen"); } },
    log(message, type="info") {
      const event = {id:uid(),message,type,time:new Date().toISOString()};
      this.events = this.events || [];
      this.events.unshift(event);
      this.events = this.events.slice(0,200);
    }
  };

  const MinkoFileSystem = {
    list(){ return MinkoCore.state.files; },
    create(name,type="file",content=""){
      if(!name.trim()) return null;
      const item={id:uid(),name:name.trim(),type,content};
      MinkoCore.state.files.push(item); MinkoCore.save();
      MinkoCore.log(`Datei erstellt: ${item.name}`);
      MinkoNotificationCenter.push("Dateimanager", `${item.name} wurde erstellt`);
      return item;
    },
    rename(id,name){
      const item=this.list().find(x=>x.id===id);
      if(item){item.name=name.trim()||item.name;MinkoCore.save();MinkoCore.log(`Umbenannt: ${item.name}`);}
    },
    delete(id){ const i=this.list().findIndex(x=>x.id===id); if(i>-1){const [item]=this.list().splice(i,1);MinkoCore.save();MinkoCore.log(`Gelöscht: ${item.name}`);}},
    search(q){const n=q.toLowerCase();return this.list().filter(x=>x.name.toLowerCase().includes(n)||String(x.content||"").toLowerCase().includes(n));}
  };

  const MinkoNotificationCenter = {
    push(title,message){
      MinkoCore.state.notifications.unshift({id:uid(),title,message,time:new Date().toLocaleTimeTimeString?.() || new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});
      MinkoCore.state.notifications=MinkoCore.state.notifications.slice(0,30);MinkoCore.save();this.render();
      const toast=document.createElement("div");toast.className="toast";toast.innerHTML=`<b>${escapeHtml(title)}</b><p>${escapeHtml(message)}</p>`;$("#toastRegion")?.appendChild(toast);setTimeout(()=>toast.remove(),3800);
    },
    render(){
      const list=$("#notificationList");if(!list)return;
      list.innerHTML=MinkoCore.state.notifications.length ? MinkoCore.state.notifications.map(n=>`<article class="notification-card"><b>${escapeHtml(n.title)}</b><p>${escapeHtml(n.message)}</p></article>`).join("") : `<div style="text-align:center;color:var(--muted);padding:40px 10px">Keine neuen Benachrichtigungen</div>`;
    }
  };

  const MinkoThemeEngine = {
    apply(){
      const s=MinkoCore.state;
      document.body.classList.toggle("light",s.theme==="light");
      document.body.classList.toggle("no-animations",s.animations===false);
      document.documentElement.style.setProperty("--accent",s.accent);
      const rgb=hexToRgb(s.accent);document.documentElement.style.setProperty("--accent-rgb",rgb?`${rgb.r},${rgb.g},${rgb.b}`:"108,99,255");
      document.documentElement.style.setProperty("--font",`"${s.font}","Segoe UI",sans-serif`);
      document.documentElement.style.setProperty("--scale",String(s.fontSize/16));
      $("#desktop")?.style.setProperty("filter",`brightness(${s.brightness/100})`);
    }
  };
  function hexToRgb(hex){const m=String(hex).replace("#","").match(/.{2}/g);return m?{r:parseInt(m[0],16),g:parseInt(m[1],16),b:parseInt(m[2],16)}:null}

  const appCatalog=[
    ["Browser","🌐"],["Taschenrechner","＋"],["Kalender","▣"],["Uhr","◷"],["Notizen","▤"],["Texteditor","T"],
    ["Bildbetrachter","▧"],["Galerie","▦"],["Musikplayer","♫"],["Videoplayer","▶"],["Terminal",">_"],
    ["Systemmonitor","▥"],["App-Store","⬡"],["Wetter","☀"],["E-Mail-Demo","✉"],["Kontakt","♟"],
    ["Aufgaben","✓"],["Bildschirmaufnahme-Demo","●"],["Dateikomprimierung","▱"],["PDF-Betrachter","PDF"],
    ["Dokumente","D"],["Tabellen-App","▦"],["Präsentation","P"],["Zeichenprogramm","✎"],["Screenshot","▣"],
    ["QR-Code","QR"],["Einheitenrechner","⇄"],["Weltzeituhr","◷"],["Stoppuhr","◴"],["Timer","⏱"],
    ["Sprachmemo","🎙"],["Netzwerkdiagnose","◉"],["Dateimanager","▰"],["Einstellungen","⚙"],["Dashboard","▦"],
    ["Hilfe","?"],["App-Verwaltung","▧"],["Sicherheit","◆"],["Backup","↥"],["Update-Center","↻"]
  ];
  const appMap=new Map(appCatalog);

  const MinkoAppManager={
    open(name){
      MinkoCore.state.recent=[name,...MinkoCore.state.recent.filter(x=>x!==name)].slice(0,8);MinkoCore.save();
      MinkoDesktop.renderTaskApps();
      MinkoWindowManager.open(name);
    }
  };

  const MinkoWindowManager={
    nextZ:200,
    open(name){
      const existing=$$(".os-window").find(w=>w.dataset.app===name);
      if(existing){existing.classList.remove("minimized");existing.style.zIndex=++this.nextZ;return existing;}
      const w=document.createElement("section");w.className="os-window";w.dataset.app=name;
      const offset=($$(".os-window").length%8)*24;
      w.style.width= name==="Systemmonitor"||name==="Einstellungen"?"760px":"640px";
      w.style.height=name==="Terminal"?"430px":"470px";
      w.style.left=`calc(50% - ${parseInt(w.style.width)/2}px + ${offset}px)`;w.style.top=`calc(50% - ${parseInt(w.style.height)/2}px + ${offset}px)`;
      w.style.zIndex=++this.nextZ;
      w.innerHTML=`<header class="titlebar"><div class="titlebar-title"><span>${escapeHtml(appMap.get(name)||"◫")}</span>${escapeHtml(name)}</div><div class="window-controls"><button class="min" title="Minimieren">—</button><button class="max" title="Maximieren">□</button><button class="close" title="Schließen">×</button></div></header><div class="window-content">${appRenderer(name)}</div><div class="window-resize"></div>`;
      $("#windowLayer").appendChild(w);
      bindWindow(w);bindAppEvents(w,name);
      MinkoDesktop.renderTaskApps();
      MinkoNotificationCenter.push("Anwendung gestartet",`${name} wurde geöffnet`);
      MinkoCore.log(`App gestartet: ${name}`);
      return w;
    },
    close(w){w.remove();MinkoDesktop.renderTaskApps()},
    focus(w){w.style.zIndex=++this.nextZ}
  };

  function bindWindow(w){
    const title=$(".titlebar",w);let dragging=false,sx=0,sy=0,ox=0,oy=0;
    title.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;dragging=true;MinkoWindowManager.focus(w);sx=e.clientX;sy=e.clientY;const r=w.getBoundingClientRect();ox=r.left;oy=r.top;title.setPointerCapture(e.pointerId)});
    title.addEventListener("pointermove",e=>{if(!dragging||w.classList.contains("maximized"))return;w.style.left=`${ox+e.clientX-sx}px`;w.style.top=`${Math.max(0,oy+e.clientY-sy)}px`});
    title.addEventListener("pointerup",()=>dragging=false);
    $(".close",w).onclick=()=>MinkoWindowManager.close(w);
    $(".min",w).onclick=()=>{w.classList.add("minimized");MinkoDesktop.renderTaskApps()};
    $(".max",w).onclick=()=>w.classList.toggle("maximized");
    w.addEventListener("pointerdown",()=>MinkoWindowManager.focus(w));
  }

  function appRenderer(name){
    if(name==="Dateimanager")return fileApp();
    if(name==="Einstellungen")return settingsApp();
    if(name==="Terminal")return terminalApp();
    if(name==="Taschenrechner")return calculatorApp();
    if(name==="Notizen")return notesApp();
    if(name==="Aufgaben")return tasksApp();
    if(name==="Browser")return browserApp();
    if(name==="App-Store")return storeApp();
    if(name==="Systemmonitor"||name==="Dashboard")return monitorApp(name);
    if(name==="Kalender")return calendarApp();
    if(name==="Wetter")return weatherApp();
    if(name==="Musikplayer")return musicApp();
    if(name==="Kontakt")return contactsApp();
    if(name==="Hilfe")return helpApp();
    if(name==="Sicherheit")return securityApp();
    if(name==="Backup")return backupApp();
    if(name==="Update-Center")return updateApp();
    if(name==="App-Verwaltung")return appManagerApp();
    if(name==="Netzwerkdiagnose")return networkApp();
    if(name==="Stoppuhr")return stopwatchApp();
    if(name==="Timer")return timerApp();
    if(name==="Weltzeituhr")return worldClockApp();
    if(name==="Einheitenrechner")return unitApp();
    if(name==="QR-Code")return qrApp();
    if(name==="Bildschirmaufnahme-Demo"||name==="Sprachmemo")return mediaDemoApp(name);
    if(name==="Texteditor")return textEditorApp();
    if(name==="Dokumente"||name==="Tabellen-App"||name==="Präsentation")return officeApp(name);
    if(name==="Zeichenprogramm")return drawingApp();
    if(name==="Screenshot")return screenshotApp();
    if(name==="PDF-Betrachter")return pdfApp();
    if(name==="Dateikomprimierung")return archiveApp();
    if(name==="Bildbetrachter"||name==="Galerie")return galleryApp();
    if(name==="Videoplayer")return videoApp();
    if(name==="E-Mail-Demo")return mailApp();
    if(name==="Uhr")return clockApp();
    if(name==="Systeminformationen")return monitorApp(name);
    return genericApp(name);
  }

  function fileApp(){
    const rows=MinkoFileSystem.list().map(f=>`<button class="file-card" data-file-id="${f.id}"><span>${f.type==="folder"?"📁":"📄"}</span><small>${escapeHtml(f.name)}</small></button>`).join("");
    return `<div class="app-shell"><aside class="app-sidebar"><button class="active">🏠 Start</button><button>⭐ Favoriten</button><button>🕘 Zuletzt</button><button>🗑 Papierkorb</button></aside><main class="app-main"><div class="app-toolbar"><input id="fileSearch" placeholder="Dateien suchen"><button id="newFile" class="btn primary">Neue Datei</button><button id="newFolder" class="btn ghost">Neuer Ordner</button></div><div class="file-grid" id="fileGrid">${rows||"<p style='color:var(--muted)'>Keine Dateien</p>"}</div></main></div>`;
  }
  function settingsApp(){
    return `<div class="settings-layout"><aside class="settings-nav"><button class="active" data-page="system">System</button><button data-page="personal">Personalisierung</button><button data-page="network">Netzwerk</button><button data-page="privacy">Datenschutz</button><button data-page="about">Info</button></aside><main class="settings-main" id="settingsMain">${settingsPage("system")}</main></div>`;
  }
  function settingsPage(page){
    if(page==="personal")return `<h2>Personalisierung</h2><div class="setting-row"><label>Design<small>Helles oder dunkles Erscheinungsbild</small></label><select id="themeSelect"><option value="dark">Dunkel</option><option value="light">Hell</option></select></div><div class="setting-row"><label>Akzentfarbe</label><input id="accentColor" type="color" value="${MinkoCore.state.accent}"></div><div class="setting-row"><label>Schriftgröße</label><input id="fontSize" type="range" min="14" max="20" value="${MinkoCore.state.fontSize}"></div><div class="setting-row"><label>Animationen</label><input id="animationsToggle" type="checkbox" ${MinkoCore.state.animations!==false?"checked":""}></div>`;
    if(page==="network")return `<h2>Netzwerk</h2><div class="setting-row"><label>WLAN<small>${MinkoCore.state.wifi?"Verbunden (simulation)":"Aus"}</small></label><input id="wifiToggle" type="checkbox" ${MinkoCore.state.wifi?"checked":""}></div><div class="setting-row"><label>Bluetooth</label><input id="bluetoothToggle" type="checkbox" ${MinkoCore.state.bluetooth?"checked":""}></div><div class="setting-row"><label>Flugmodus</label><input id="flightToggle" type="checkbox"></div>`;
    if(page==="privacy")return `<h2>Datenschutz</h2><div class="setting-row"><label>App-Berechtigungen<small>Lokale Browserberechtigungen werden hier simuliert.</small></label><select><option>Kamera erlaubt</option><option>Kamera blockiert</option></select></div><button id="exportState" class="btn primary">Einstellungen exportieren</button> <button id="resetState" class="btn ghost">Simulation zurücksetzen</button>`;
    if(page==="about")return `<h2>Über MINKO OS</h2><div class="app-row"><span>Version</span><b>1.0</b></div><div class="app-row"><span>Gerät</span><b>${escapeHtml(MinkoCore.state.profile.device)}</b></div><div class="app-row"><span>Benutzer</span><b>${escapeHtml(MinkoCore.state.profile.name)}</b></div><div class="app-row"><span>Plattform</span><b>Browser-Simulation</b></div><button id="exportSystem" class="btn primary" style="margin-top:12px">Systeminformationen exportieren</button>`;
    return `<h2>System</h2><div class="setting-row"><label>Bildschirmhelligkeit</label><input id="brightnessSetting" type="range" min="40" max="100" value="${MinkoCore.state.brightness}"></div><div class="setting-row"><label>Lautstärke</label><input id="volumeSetting" type="range" min="0" max="100" value="${MinkoCore.state.volume}"></div><div class="setting-row"><label>Gerätename</label><input id="deviceName" value="${escapeHtml(MinkoCore.state.profile.device)}"></div><div class="setting-row"><label>Systemstatus</label><b class="badge">Getestet</b></div>`;
  }
  function terminalApp(){return `<div class="terminal"><div class="terminal-output" id="terminalOutput">MINKO Shell 1.0\nGeben Sie 'help' für Befehle ein.\n</div><div class="terminal-line"><span>minko@${escapeHtml(MinkoCore.state.profile.device)}:~$&nbsp;</span><input id="terminalInput" autocomplete="off"></div></div>`}
  function calculatorApp(){return `<div class="calculator"><div class="calc-display" id="calcDisplay">0</div><div class="calc-grid">${["C","±","%","÷","7","8","9","×","4","5","6","−","1","2","3","+","0",".","⌫","="].map((x,i)=>`<button class="${i>=3&&([3,7,11,15,19].includes(i))?"op":""}" data-calc="${escapeHtml(x)}">${x}</button>`).join("")}</div></div>`}
  function notesApp(){return `<div style="height:100%"><div class="app-toolbar"><input id="noteTitle" value="Meine Notiz"><button id="saveNote" class="btn primary">Speichern</button></div><textarea class="notes-area" id="notesArea">${escapeHtml(MinkoCore.state.notes)}</textarea></div>`}
  function tasksApp(){return `<div><div class="app-toolbar"><input id="taskInput" placeholder="Neue Aufgabe"><button id="addTask" class="btn primary">Hinzufügen</button></div><div id="taskList">${taskRows()}</div></div>`}
  function taskRows(){return MinkoCore.state.tasks.map(t=>`<div class="todo-row ${t.done?"done":""}" data-task="${t.id}"><input type="checkbox" ${t.done?"checked":""}><span>${escapeHtml(t.text)}</span><button>×</button></div>`).join("")}
  function browserApp(){return `<div style="height:100%"><div class="browser-bar"><input id="browserUrl" value="minko://start"><button id="browserGo" class="btn primary">Öffnen</button></div><div class="browser-page" id="browserPage"><h2>Minko Startseite</h2><p>Eine lokale Browser-Simulation. Netzwerkfunktionen werden auf Browser-Ebene angeboten.</p><button class="btn primary" data-local-page="weather">Wetter ansehen</button></div></div>`}
  function storeApp(){const items=appCatalog.slice(0,18).map(([n,i])=>`<div class="app-row"><div class="app-icon">${i}</div><div><b>${n}</b><br><small style="color:var(--muted)">Lokale Demo-App</small></div><button data-install="${n}">${MinkoCore.state.installed.includes(n)? "Installiert":"Installieren"}</button></div>`).join("");return `<div><div class="app-toolbar"><input id="storeSearch" placeholder="Apps suchen"><select><option>Alle Kategorien</option><option>Produktivität</option><option>System</option></select></div><div class="app-list" id="storeList">${items}</div></div>`}
  function monitorApp(name){return `<div style="padding:18px"><h2>${name==="Dashboard"?"MINKO Dashboard":"Live-Ressourcen"}</h2><small style="color:var(--muted)">Simulierte Browserwerte — keine echten Hardwaremessungen</small><div class="system-canvas" style="margin-top:12px"><div class="monitor-chart" id="monitorChart">${Array.from({length:50},()=>`<i class="monitor-bar" style="height:${20+Math.random()*70}%"></i>`).join("")}</div></div><div class="mini-grid" style="margin-top:12px"><span>CPU (sim)<b id="cpuMonitor">${18+Math.round(Math.random()*20)}%</b></span><span>RAM (sim)<b>${42+Math.round(Math.random()*20)}%</b></span><span>Fenster (live)<b>${$$(".os-window").length}</b></span></div></div>`}
  function calendarApp(){const cells=Array.from({length:35},(_,i)=>`<div style="aspect-ratio:1;border-radius8px;display:grid;place-items:center;background:${i===17?"var(--accent)": "rgba(255,255,255,.05)"}">${i+1>31?"":i+1}</div>`).join("");return `<div style="padding:16px"><h2>Dezember 2026</h2><div style="display:grid;grid-template-columns:repeat(7,1fr);gap6px">${cells}</div></div>`}
  function weatherApp(){return `<div style="padding:20px;text-align:center"><div style="font-size:72px">☀️</div><h1 style="font-size:48px;margin:8px">21°</h1><p style="color:var(--muted)">Berlin · lokal simuliert</p><div class="mini-grid"><span>Gefühlt<b>20°</b></span><span>Feuchte<b>54%</b></span><span>Wind<b>8 km/h</b></span></div></div>`}
  function musicApp(){return `<div style="height:100%;display:grid;place-items:center;text-align:center"><div><div style="font-size:80px">♫</div><h2>Ambient Session</h2><p style="color:var(--muted)">Lokale Medien-Demo</p><button id="musicToggle" class="btn primary">▶ Abspielen</button></div></div>`}
  function contactsApp(){return `<div><div class="app-toolbar"><input placeholder="Kontakte suchen"><button class="btn primary" id="addContact">Kontakt hinzufügen</button></div><div class="app-list" id="contactList"><div class="app-row"><span>👩</span><div><b>Anna Müller</b><br><small>anna@example.local</small></div></div><div class="app-row"><span>🧑</span><div><b>Leo Schmidt</b><br><small>leo@example.local</small></div></div></div></div>`}
  function helpApp(){return `<div style="padding:18px"><h2>Hilfezentrum</h2><div class="app-list">${["Tastenkombinationen","Startmenü verwenden","Fenster verwalten","Einstellungen sichern"].map(x=>`<div class="app-row"><b>${x}</b><button data-help="${x}">Anzeigen</button></div>`).join("")}</div></div>`}
  function securityApp(){return `<div style="padding:18px"><h2>Sicherheitsdashboard</h2><div class="app-row"><span>Passwort</span><b class="badge">Eingerichtet</b></div><div class="app-row"><span>Sitzung</span><b class="badge">Geschützt</b></div><div class="app-row"><span>PIN</span><b class="badge">Aktiv</b></div><div class="setting-row"><label>Automatische Sperre</label><select><option>5 Minuten</option><option>15 Minuten</option><option>Nie</option></select></div></div>`}
  function backupApp(){return `<div style="padding:18px"><h2>Backup & Wiederherstellung</h2><p style="color:var(--muted)">Lokale Datensicherung in diesem Browser.</p><button class="btn primary" id="createBackup">Backup erstellen</button><button class="btn ghost" id="downloadBackup">Exportieren</button><div id="backupInfo" style="margin-top:16px"></div></div>`}
  function updateApp(){return `<div style="padding:18px"><h2>Update-Center</h2><div class="app-row"><b>MINKO OS 1.0</b><span class="badge">Aktuell</span></div><button class="btn primary" id="checkUpdate" style="margin-top:12px">Nach Updates suchen</button></div>`}
  function appManagerApp(){return `<div style="padding:18px"><h2>App-Verwaltung</h2><div class="app-list">${MinkoCore.state.installed.map(n=>`<div class="app-row"><div class="app-icon">${appMap.get(n)||"•"}</div><b>${n}</b><button data-remove-app="${n}">Deinstallieren</button></div>`).join("")}</div></div>`}
  function networkApp(){return `<div style="padding:18px"><h2>Netzwerkdiagnose</h2><div class="app-row"><span>WLAN-Simulation</span><b>${MinkoCore.state.wifi?"Verbunden":"Getrennt"}</b></div><button class="btn primary" id="runNetworkTest" style="margin-top:12px">Verbindung testen</button><pre id="networkOutput" style="color:var(--muted)"></pre></div>`}
  function stopwatchApp(){return `<div style="display:grid;place-items:center;height:100%"><div style="text-align:center"><h1 id="stopwatchDisplay" style="font-size:54px;margin:10px">00:00.00</h1><button id="stopwatchToggle" class="btn primary">Start</button></div></div>`}
  function timerApp(){return `<div style="display:grid;place-items:center;height:100%"><div style="text-align:center"><input id="timerMinutes" type="number" min="1" value="5" style="width:100px;text-align:center"><h1 id="timerDisplay">05:00</h1><button id="timerStart" class="btn primary">Start</button></div></div>`}
  function worldClockApp(){return `<div style="padding:18px"><h2>Weltzeituhr</h2>${["Berlin","London","New York","Tokio"].map(c=>`<div class="app-row"><b>${c}</b><span>${new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",timeZone:c==="London"?"Europe/London":c==="New York"?"America/New_York":c==="Tokio"?"Asia/Tokyo":"Europe/Berlin"})}</span></div>`).join("")}</div>`}
  function unitApp(){return `<div style="padding:18px"><div class="app-toolbar"><input id="unitValue" type="number" value="1"><select id="unitType"><option value="km-mi">Kilometer → Meilen</option><option value="c-f">Celsius → Fahrenheit</option><option value="kg-lb">Kilogramm → Pfund</option></select></div><h2 id="unitResult">0.621371 meilen</h2></div>`}
  function qrApp(){return `<div style="display:grid;place-items:center;height:100%;text-align:center"><div><input id="qrText" value="https://minko.local" style="width:260px"><div id="qrVisual" style="width:180px;height:180px;margin:16px auto;background:repeating-conic-gradient(#fff 0 25%,#111 0 50%) 50%/20px 20px;border-radius12px"></div><button id="qrCreate" class="btn primary">QR-Simulation erstellen</button></div></div>`}
  function mediaDemoApp(name){return `<div style="display:grid;place-items:center;height:100%;text-align:center"><div><div style="font-size:70px">${name.includes("Sprach")?"🎙":"●"}</div><h2>${name}</h2><p style="color:var(--muted)">Browser-Berechtigung erforderlich; Aufnahme ist simuliert.</p><button id="mediaDemoBtn" class="btn primary">Aufnahme starten</button></div></div>`}
  function textEditorApp(){return `<div style="height:100%;display:flex;flex-direction:column"><div class="app-toolbar"><button id="downloadText" class="btn primary">Speichern</button></div><textarea id="textEditor" class="notes-area" placeholder="Text eingeben…"></textarea></div>`}
  function officeApp(name){return name==="Tabellen-App"?`<div style="padding:12px;overflow:auto"><table style="border-collapse:collapse">${Array.from({length:8},(_,r)=>`<tr>${Array.from({length:7},(_,c)=>`<td contenteditable style="width90px;height32px;border:1px solid rgba(255,255,255,.12)">${r===0?"A "+(c+1):""}</td>`).join("")}</tr>`).join("")}</table></div>`:`<div style="padding:30px"><h1 contenteditable>${name==="Dokumente"?"Unbenanntes Dokument":"MINKO Präsentation"}</h1><p contenteditable>Text hier eingeben…</p></div>`}
  function drawingApp(){return `<div style="height:100%;display:flex;flex-direction:column"><div class="app-toolbar"><input id="drawColor" type="color" value="#6c63ff"><button id="clearCanvas" class="btn ghost">Leeren</button></div><canvas id="drawCanvas" style="width:100%;flex:1;background:white;cursor:crosshair"></canvas></div>`}
  function screenshotApp(){return `<div style="display:grid;place-items:center;height:100%;text-align:center"><div><div style="font-size:70px">▣</div><h2>Screenshot-Tool</h2><button id="screenshotBtn" class="btn primary">Bildschirm erfassen</button><p id="screenshotResult" style="color:var(--muted)"></p></div></div>`}
  function pdfApp(){return `<div style="padding:18px"><input type="file" accept="application/pdf" id="pdfInput"><div id="pdfPreview" style="margin-top:12px;height:350px;border-radius12px;background:white;color:#334155;padding40px"><h2>PDF Vorschau</h2><p>Wählen Sie eine lokale PDF-Datei aus.</p></div></div>`}
  function archiveApp(){return `<div style="padding:18px"><h2>Dateien komprimieren</h2><input type="file" multiple id="archiveFiles"><button id="archiveBtn" class="btn primary" style="margin-top:12px">ZIP-Demo erstellen</button><div id="archiveOutput" style="color:var(--muted);margin-top:12px"></div></div>`}
  function galleryApp(){return `<div class="file-grid" style="padding:12px">${["🌅","🌄","🌌","🏙","🌊","🌿"].map((x,i)=>`<div class="file-card" style="font-size:44px"><span>${x}</span><small>Bild ${i+1}</small></div>`).join("")}</div>`}
  function videoApp(){return `<div style="display:grid;place-items:center;height:100%;text-align:center"><div><div style="width:420px;height:220px;max-width:80vw;background:linear-gradient(135deg,#1f2937,#374151);border-radius16px;display:grid;place-items:center;font-size60px">▶</div><p style="color:var(--muted)">Lokale Video-Demo</p></div></div>`}
  function mailApp(){return `<div class="app-shell"><aside class="app-sidebar"><button class="active">Posteingang</button><button>Entwürfe</button><button>Gesendet</button></aside><main class="app-main"><h2>Willkommen</h2><div class="app-row"><b>Willkommensnachricht</b><span style="margin-left:auto;color:var(--muted)">Heute</span></div><div class="app-row"><b>MINKO OS Demo</b><span style="margin-left:auto;color:var(--muted)">Gestern</span></div></main></div>`}
  function clockApp(){return `<div style="display:grid;place-items:center;height:100%;text-align:center"><div><h1 id="clockLarge" style="font-size64px;margin:0">00:00:00</h1><p id="clockDate" style="color:var(--muted)">Datum</p></div></div>`}
  function genericApp(name){return `<div style="padding:18px"><h2>${escapeHtml(name)}</h2><p style="color:var(--muted)">Die ${escapeHtml(name)}-Oberfläche ist in MINKO OS 1.0 lokal integriert.</p><div class="app-row"><b>Status</b><span class="badge">Bereit</span></div><button class="btn primary" data-generic-action="${escapeHtml(name)}" style="margin-top:12px">Aktion testen</button></div>`}

  function bindAppEvents(w,name){
    $$(".settings-nav button",w).forEach(b=>b.onclick=()=>{$$(".settings-nav button",w).forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#settingsMain",w).innerHTML=settingsPage(b.dataset.page);bindSettings(w)});
    bindSettings(w);
    if(name==="Dateimanager")bindFiles(w);
    if(name==="Terminal")bindTerminal(w);
    if(name==="Taschenrechner")bindCalculator(w);
    if(name==="Notizen")bindNotes(w);
    if(name==="Aufgaben")bindTasks(w);
    if(name==="Browser")bindBrowser(w);
    if(name==="App-Store")bindStore(w);
    if(name==="App-Verwaltung")bindAppManager(w);
    if(name==="Systemmonitor")bindMonitor(w);
    if(name==="Musikplayer")$("#musicToggle",w).onclick=e=>{e.target.textContent=e.target.textContent.includes("Abspielen")?"■ Stoppen":"▶ Abspielen"};
    if(name==="Netzwerkdiagnose")bindNetwork(w);
    if(name==="Stoppuhr")bindStopwatch(w);
    if(name==="Timer")bindTimer(w);
    if(name==="Einheitenrechner")bindUnit(w);
    if(name==="QR-Code")$("#qrCreate",w).onclick=()=>MinkoNotificationCenter.push("QR-Code","Lokale QR-Simulation aktualisiert");
    if(name==="Sprachmemo"||name==="Bildschirmaufnahme-Demo")$("#mediaDemoBtn",w).onclick=e=>{const on=e.target.textContent.includes("start");e.target.textContent=on?"Aufnahme stoppen":"Aufnahme starten";MinkoNotificationCenter.push(name,on?"Aufnahme gestartet":"Aufnahme beendet","")};
    if(name==="Texteditor")$("#downloadText",w).onclick=()=>{MinkoFileSystem.create("Dokument-"+Date.now()+".txt","file",$("#textEditor",w).value);MinkoNotificationCenter.push("Texteditor","Dokument gespeichert")};
    if(name==="Zeichenprogramm")bindDrawing(w);
    if(name==="Screenshot")$("#screenshotBtn",w).onclick=()=>{$("#screenshotResult",w).textContent="Screenshot simuliert — Bereich ausgewählt"} ;
    if(name==="PDF-Betrachter")$("#pdfInput",w).onchange=e=>{const f=e.target.files[0];if(f)$("#pdfPreview",w).innerHTML=`<h2>${escapeHtml(f.name)}</h2><p>${Math.round(f.size/1024)} KB</p>`};
    if(name==="Dateikomprimierung")$("#archiveBtn",w).onclick=()=>{$("#archiveOutput",w).textContent=`${$("#archiveFiles",w).files.length} Datei(en) für lokales ZIP-Archiv vorbereitet`};
    if(name==="Einstellungen")bindSettings(w);
    if(name==="Backup")bindBackup(w);
    if(name==="Update-Center")$("#checkUpdate",w).onclick=()=>MinkoNotificationCenter.push("Update-Center","Sie verwenden die aktuelle Version");
    if(name==="Uhr")bindClock(w);
    if(name==="Kontakt")$("#addContact",w).onclick=()=>{$("#contactList",w).insertAdjacentHTML("beforeend",'<div class="app-row"><span>👤</span><div><b>Neuer Kontakt</b><br><small>Lokal gespeichert</small></div></div>')};
    $$("[data-generic-action]",w).forEach(b=>b.onclick=()=>MinkoNotificationCenter.push(b.dataset.genericAction,"Aktion erfolgreich ausgeführt"));
  }

  function bindSettings(w){
    const t=$("#themeSelect",w);if(t){t.value=MinkoCore.state.theme;t.onchange=()=>{MinkoCore.state.theme=t.value;MinkoThemeEngine.apply();MinkoCore.save()} }
    const ac=$("#accentColor",w);if(ac){ac.oninput=()=>{MinkoCore.state.accent=ac.value;MinkoThemeEngine.apply();MinkoCore.save()} }
    const fs=$("#fontSize",w);if(fs){fs.oninput=()=>{MinkoCore.state.fontSize=+fs.value;MinkoThemeEngine.apply();MinkoCore.save()} }
    const anim=$("#animationsToggle",w);if(anim){anim.onchange=()=>{MinkoCore.state.animations=anim.checked;MinkoThemeEngine.apply();MinkoCore.save()} }
    const br=$("#brightnessSetting",w);if(br){br.oninput=()=>{MinkoCore.state.brightness=+br.value;MinkoThemeEngine.apply();MinkoCore.save()} }
    const vo=$("#volumeSetting",w);if(vo){vo.oninput=()=>{MinkoCore.state.volume=+vo.value;MinkoCore.save()} }
    const dn=$("#deviceName",w);if(dn){dn.onchange=()=>{MinkoCore.state.profile.device=dn.value||"MINKO-PC";MinkoCore.save()} }
    const wi=$("#wifiToggle",w);if(wi){wi.onchange=()=>{MinkoCore.state.wifi=wi.checked;MinkoCore.save()} }
    const bt=$("#bluetoothToggle",w);if(bt){bt.onchange=()=>{MinkoCore.state.bluetooth=bt.checked;MinkoCore.save()} }
    const reset=$("#resetState",w);if(reset)reset.onclick=()=>{localStorage.removeItem(MinkoCore.storageKey);location.reload()};
    const exp=$("#exportState",w)||$("#exportSystem",w);if(exp)exp.onclick=()=>downloadText("minko-system.json",JSON.stringify(MinkoCore.state,null,2));
  }
  function bindFiles(w){
    $("#newFile",w).onclick=()=>{const n=prompt("Dateiname","Neue Datei.txt");if(n)MinkoFileSystem.create(n)};
    $("#newFolder",w).onclick=()=>{const n=prompt("Ordnername","Neuer Ordner");if(n)MinkoFileSystem.create(n,"folder")};
    $$(".file-card",w).forEach(b=>b.ondblclick=()=>{const f=MinkoFileSystem.list().find(x=>x.id===b.dataset.fileId);if(f&&f.type!=="folder"){MinkoAppManager.open("Texteditor");setTimeout(()=>{$("#textEditor")&&( $("#textEditor").value=f.content||"")},50)}});
    $("#fileSearch",w).oninput=e=>{const result=MinkoFileSystem.search(e.target.value);$("#fileGrid",w).innerHTML=result.map(f=>`<button class="file-card" data-file-id="${f.id}"><span>${f.type==="folder"?"📁":"📄"}</span><small>${escapeHtml(f.name)}</small></button>`).join("")||'<p>Keine Treffer</p>'};
  }
  function bindTerminal(w){
    const input=$("#terminalInput",w),out=$("#terminalOutput",w);
    input.onkeydown=e=>{if(e.key!=="Enter")return;const cmd=input.value.trim();input.value="";out.textContent+=`minko@${MinkoCore.state.profile.device}:~$ ${cmd}\n`;const [a,b]=cmd.split(" ");let response="";
      if(a==="help")response="Befehle: help, ls, whoami, date, uname, uptime, clear, echo, pwd, ps";
      else if(a==="ls")response=MinkoFileSystem.list().map(x=>x.name).join("  ")||"";
      else if(a==="whoami")response=MinkoCore.state.profile.name;
      else if(a==="date")response=new Date().toString();
      else if(a==="uname")response="MINKO OS 1.0 Browser Kernel";
      else if(a==="uptime")response="Systemlaufzeit-Simulation: "+Math.floor(performance.now()/1000)+" Sekunden";
      else if(a==="clear")out.textContent="";
      else if(a==="echo")response=cmd.slice(5);
      else if(a==="pwd")response="/home/"+MinkoCore.state.profile.name.toLowerCase();
      else if(a==="ps")response="PID  NAME\n1    minko-core\n42   desktop-shell\n73   minko-shell";
      else if(cmd)response=`${a}: Befehl nicht gefunden`;
      if(response)out.textContent+=response+"\n";
    };
  }
  function bindCalculator(w){let expr="";const disp=$("#calcDisplay",w);$$("[data-calc]",w).forEach(b=>b.onclick=()=>{const v=b.dataset.calc;if(v==="C")expr="";else if(v==="="){try{expr=String(Function('"use strict";return ('+expr.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-")+')')())}catch{expr="Fehler"}}else if(v==="⌫")expr=expr.slice(0,-1);else if(v==="±")expr="("+expr+")*-1";else expr+=v;disp.textContent=expr||"0"})}
  function bindNotes(w){$("#saveNote",w).onclick=()=>{MinkoCore.state.notes=$("#notesArea",w).value;MinkoFileSystem.create(($("#noteTitle",w).value||"Notiz")+".txt","file",MinkoCore.state.notes);MinkoCore.save();MinkoNotificationCenter.push("Notizen","Notiz gespeichert")}}
  function bindTasks(w){$("#addTask",w).onclick=()=>{const i=$("#taskInput",w);if(!i.value.trim())return;MinkoCore.state.tasks.push({id:uid(),text:i.value.trim(),done:false});i.value="";MinkoCore.save();$("#taskList",w).innerHTML=taskRows();bindTaskRows(w)};bindTaskRows(w)}
  function bindTaskRows(w){$$(".todo-row",w).forEach(r=>{$("input",r).onchange=()=>{const t=MinkoCore.state.tasks.find(x=>x.id===r.dataset.task);if(t){t.done=$("input",r).checked;MinkoCore.save();r.classList.toggle("done",t.done)}};$("button",r).onclick=()=>{MinkoCore.state.tasks=MinkoCore.state.tasks.filter(x=>x.id!==r.dataset.task);MinkoCore.save();r.remove()}})}
  function bindBrowser(w){const go=()=>{const u=$("#browserUrl",w).value;$("#browserPage",w).innerHTML=u.startsWith("minko://")?`<h2>${escapeHtml(u.split("://")[1]||"Start")}</h2><p>Lokale Seite geladen.</p>`:`<h2>Externe Seite</h2><p>Aus Sicherheitsgründen wird eine Vorschau angezeigt: ${escapeHtml(u)}</p>`};$("#browserGo",w).onclick=go;$$("[data-local-page]",w).forEach(b=>b.onclick=()=>MinkoAppManager.open("Wetter"))}
  function bindStore(w){
    $$("[data-install]",w).forEach(b=>b.onclick=()=>{const n=b.dataset.install;if(!MinkoCore.state.installed.includes(n)){MinkoCore.state.installed.push(n);MinkoCore.save();b.textContent="Installiert";MinkoNotificationCenter.push("App-Store",n+" wurde installiert")}else MinkoNotificationCenter.push("App-Store",n+" ist bereits installiert")});
    $("#storeSearch",w).oninput=e=>{const q=e.target.value.toLowerCase();$$(".app-row",w).forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?"flex":"none")};
  }
  function bindAppManager(w){$$("[data-remove-app]",w).forEach(b=>b.onclick=()=>{MinkoCore.state.installed=MinkoCore.state.installed.filter(n=>n!==b.dataset.removeApp);MinkoCore.save();b.closest(".app-row").remove()})}
  function bindMonitor(w){setInterval(()=>{const c=$("#cpuMonitor",w);if(c)c.textContent=(12+Math.round(Math.random()*35))+"%";const chart=$("#monitorChart",w);if(chart){const bars=$$(".monitor-bar",chart);bars.forEach(b=>b.style.height=(20+Math.random()*75)+"%")}},1200)}
  function bindNetwork(w){$("#runNetworkTest",w).onclick=()=>{$("#networkOutput",w).textContent="Test läuft…\n";setTimeout(()=>{$("#networkOutput",w).textContent+="DNS: erreichbar\nGateway: lokal simuliert\nInternet: Browserabhängig"},600)}}
  function bindStopwatch(w){let start=0,base=0,timer=null;$("#stopwatchToggle",w).onclick=e=>{if(timer){clearInterval(timer);timer=null;base+=performance.now()-start;e.target.textContent="Start"}else{start=performance.now();e.target.textContent="Stop";timer=setInterval(()=>{const ms=base+(performance.now()-start),m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,hund=Math.floor(ms/10)%100;$("#stopwatchDisplay",w).textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}.${String(hund).padStart(2,"0")}`},30)}}}
  function bindTimer(w){$("#timerStart",w).onclick=()=>{let sec=+$("#timerMinutes",w).value*60;if(sec<1)return;const i=setInterval(()=>{sec--;const m=Math.floor(sec/60),s=sec%60;$("#timerDisplay",w).textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;if(sec<=0){clearInterval(i);MinkoNotificationCenter.push("Timer","Timer abgelaufen")}},1000)}}
  function bindUnit(w){const calc=()=>{const v=+$("#unitValue",w).value,t=$("#unitType",w).value;let r=0,u="";if(t==="km-mi"){r=v*0.621371;u="Meilen"}if(t==="c-f"){r=v*9/5+32;u="°F"}if(t==="kg-lb"){r=v*2.20462;u="Pfund"}$("#unitResult",w).textContent=`${r.toFixed(4)} ${u}`};$("#unitValue",w).oninput=calc;$("#unitType",w).onchange=calc}
  function bindDrawing(w){const c=$("#drawCanvas",w);const ctx=c.getContext("2d");const resize=()=>{c.width=c.clientWidth;c.height=c.clientHeight};resize();let drawing=false;c.onpointerdown=e=>{drawing=true;c.setPointerCapture(e.pointerId)};c.onpointerup=()=>drawing=false;c.onpointermove=e=>{if(!drawing)return;const r=c.getBoundingClientRect();ctx.fillStyle=$("#drawColor",w).value;ctx.beginPath();ctx.arc(e.clientX-r.left,e.clientY-r.top,3,0,Math.PI*2);ctx.fill()};$("#clearCanvas",w).onclick=()=>ctx.clearRect(0,0,c.width,c.height)}
  function bindBackup(w){$("#createBackup",w).onclick=()=>{$("#backupInfo",w).innerHTML=`<div class="app-row"><b>Lokales Backup</b><span class="badge">${new Date().toLocaleString()}</span></div>`;MinkoCore.save();MinkoNotificationCenter.push("Backup","Lokales Backup erstellt")};$("#downloadBackup",w).onclick=()=>downloadText("minko-backup.json",JSON.stringify(MinkoCore.state,null,2))}
  function bindClock(w){setInterval(()=>{$("#clockLarge",w)&&( $("#clockLarge",w).textContent=new Date().toLocaleTimeString());$("#clockDate",w)&&($("#clockDate",w).textContent=new Date().toLocaleDateString())},1000)}
  function downloadText(name,text){const blob=new Blob([text],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

  const MinkoDesktop={
    renderIcons(){
      const icons=[["Dateimanager","📁"],["Browser","🌐"],["Notizen","📝"],["Einstellungen","⚙"],["Terminal","⌨"],["MINKO Dashboard","▦"]];
      $("#desktopIcons").innerHTML=icons.map(([n,i])=>`<button class="desktop-icon" data-app="${n}"><span class="icon">${i}</span><span>${n}</span></button>`).join("");
      $$(".desktop-icon").forEach(b=>b.ondblclick=()=>MinkoAppManager.open(b.dataset.app));
    },
    renderPinned(){
      const pinned=["Browser","Dateimanager","Einstellungen","Terminal","App-Store","Notizen","Taschenrechner","Systemmonitor","Kalender","Dashboard"];
      $("#pinnedApps").innerHTML=pinned.map(n=>`<button class="pinned-app" data-app="${n}"><span class="app-icon">${appMap.get(n)||"◫"}</span><span>${n}</span></button>`).join("");
      $$(".pinned-app").forEach(b=>b.onclick=()=>MinkoAppManager.open(b.dataset.app));
      $("#recentApps").innerHTML=(MinkoCore.state.recent.length?MinkoCore.state.recent:["Browser","Dateimanager"].filter((v,i,a)=>i<a.length)).slice(0,3).map(n=>`<button class="recent-app" data-app="${n}">${appMap.get(n)||"◫"} &nbsp;${n}</button>`).join("");
      $$(".recent-app").forEach(b=>b.onclick=()=>MinkoAppManager.open(b.dataset.app));
    },
    renderTaskApps(){
      const open=$$(".os-window").filter(w=>!w.classList.contains("minimized"));
      $("#taskApps").innerHTML=open.map(w=>`<button class="task-btn task-app open" data-app="${escapeHtml(w.dataset.app)}" title="${escapeHtml(w.dataset.app)}">${appMap.get(w.dataset.app)||"◫"}</button>`).join("");
      $$(".task-app").forEach(b=>b.onclick=()=>{const w=$$(".os-window").find(x=>x.dataset.app===b.dataset.app);if(w){w.classList.remove("minimized");MinkoWindowManager.focus(w)}});
    }
  };

  function setupFlow(){
    const steps=[
      {title:"Willkommen",body:`<p style="color:var(--muted);font-size18px">Willkommen bei MINKO OS. Wählen Sie Ihre Sprache und beginnen Sie mit der Einrichtung.</p><div class="setup-body-grid"><button class="choice-card active" data-value="Deutsch">🇩🇪 Deutsch</button><button class="choice-card" data-value="English">🇬🇧 English</button></div>`},
      {title:"Region & Netzwerk",body:`<label>Land<input id="setupCountry" value="Deutschland"></label><label>Region<input id="setupRegion" value="Berlin"></label><label>WLAN-Name<select id="setupWifi"><option>MINKO-WLAN</option><option>Privates WLAN</option><option>Offline</option></select></label>`},
      {title:"Ihr Benutzer",body:`<label>Benutzername<input id="setupName" value="${escapeHtml(MinkoCore.state.profile.name)}"></label><label>Gerätename<input id="setupDevice" value="${escapeHtml(MinkoCore.state.profile.device)}"></label><label>Konto-PIN<input id="setupPin" type="password" maxlength="6" placeholder="Optional"></label>`},
      {title:"Design auswählen",body:`<div class="setup-body-grid"><button class="choice-card active" data-theme="dark">🌙 Dunkelmodus</button><button class="choice-card" data-theme="light">☀️ Hellmodus</button><button class="choice-card" data-theme="auto">◐ Automatisch</button></div><p style="color:var(--muted)">Akzentfarbe <input id="setupAccent" type="color" value="#6c63ff" style="height44px"></p>`},
      {title:"Datenschutz & Abschluss",body:`<div class="setting-row"><label>Diagnosedaten<small>Nur lokal in der Simulation gespeichert</small></label><input type="checkbox" checked></div><div class="setting-row"><label>Nutzungsbedingungen akzeptieren</label><input id="setupTerms" type="checkbox" checked></div><p style="color:var(--muted)">Die Einrichtung ist abgeschlossen. MINKO OS startet danach auf dem Desktop.</p>`}
    ];
    let step=0;
    const render=()=>{
      $("#setupTitle").textContent=steps[step].title;$("#setupBody").innerHTML=steps[step].body;$("#setupProgress").style.width=`${(step+1)/steps.length*100}%`;
      $("#setupBack").style.visibility=step?"visible":"hidden";$("#setupNext").textContent=step===steps.length-1?"MINKO OS starten":"Weiter";
      $$(".choice-card",$("#setupBody")).forEach(b=>b.onclick=()=>{$$(".choice-card",$("#setupBody")).forEach(x=>x.classList.remove("active"));b.classList.add("active")});
    };
    $("#setupNext").onclick=()=>{
      if(step===2){const n=$("#setupName")?.value.trim(),d=$("#setupDevice")?.value.trim();if(n){MinkoCore.state.profile.name=n}if(d){MinkoCore.state.profile.device=d}}
      if(step===3){const theme=$(".choice-card.active[data-theme]",$("#setupBody"))?.dataset.theme;const accent=$("#setupAccent")?.value;if(theme==="auto")MinkoCore.state.theme=matchMedia("(prefers-color-scheme:light)").matches?"light":"dark";else if(theme)MinkoCore.state.theme=theme;if(accent)MinkoCore.state.accent=accent}
      if(step===steps.length-1){MinkoCore.state.setupComplete=true;MinkoCore.save();showDesktop();return}
      step++;render();
    };
    $("#setupBack").onclick=()=>{if(step>0){step--;render()}};
    render();
  }

  function showDesktop(){
    $("#setup").classList.add("hidden");$("#desktop").classList.remove("hidden");
    MinkoDesktop.renderIcons();MinkoDesktop.renderPinned();MinkoDesktop.renderTaskApps();MinkoNotificationCenter.render();
    MinkoThemeEngine.apply();$("#profileName").textContent=MinkoCore.state.profile.name;$("#profileAvatar").textContent=MinkoCore.state.profile.name[0]?.toUpperCase()||"A";
  }

  function bindShell(){
    $("#startBtn").onclick=e=>{e.stopPropagation();$("#startMenu").classList.toggle("open");$("#controlCenter").classList.remove("open");$("#notificationCenter").classList.remove("open")};
    $("#searchBtn").onclick=()=>openGlobalSearch();
    $("#controlBtn").onclick=e=>{e.stopPropagation();$("#controlCenter").classList.toggle("open");$("#startMenu").classList.remove("open");$("#notificationCenter").classList.remove("open")};
    $("#taskClock").onclick=e=>{e.stopPropagation();$("#notificationCenter").classList.toggle("open");$("#startMenu").classList.remove("open");$("#controlCenter").classList.remove("open")};
    $("#clearNotifications").onclick=()=>{MinkoCore.state.notifications=[];MinkoCore.save();MinkoNotificationCenter.render()};
    $("#openSettings").onclick=()=>MinkoAppManager.open("Einstellungen");
    $("#openMonitor").onclick=()=>MinkoAppManager.open("Systemmonitor");
    $("#allAppsBtn").onclick=()=>openAppLibrary();
    $("#profileBtn").onclick=()=>MinkoNotificationCenter.push("Benutzer",MinkoCore.state.profile.name+" · "+MinkoCore.state.profile.role);
    $("#powerBtn").onclick=()=>{const w=MinkoWindowManager.open("System");const c=$(".window-content",w);c.innerHTML='<div style="padding:30px;text-align:center"><h2>Sitzung beenden?</h2><button id="lockSession" class="btn ghost">Sperren</button> <button id="restartSession" class="btn primary">Neu starten</button></div>';$("#lockSession",w).onclick=()=>showLockScreen();$("#restartSession",w).onclick=()=>location.reload()};
    $("#startSearch").oninput=e=>{const q=e.target.value.toLower.trim();if(q){const matches=[...appCatalog.map(x=>x[0]),...MinkoFileSystem.list().map(x=>x.name)].filter((x,i,a)=>a.indexOf(x)===i).filter(x=>x.toLowerCase().includes(q)).slice(0,8);$("#recentApps").innerHTML=matches.map(n=>`<button class="recent-app" data-app="${n}">${escapeHtml(n)}</button>`).join("");$$(".recent-app").forEach(b=>b.onclick=()=>MinkoAppManager.open(b.dataset.app))}else MinkoDesktop.renderPinned()};
    $$("[data-control]").forEach(b=>b.onclick=()=>{
      const c=b.dataset.control;
      if(c==="wifi"){MinkoCore.state.wifi=!MinkoCore.state.wifi;b.classList.toggle("active",MinkoCore.state.wifi);$("#wifiStatus").textContent=MinkoCore.state.wifi?"Verbunden":"Aus"}
      if(c==="bluetooth"){MinkoCore.state.bluetooth=!MinkoCore.state.bluetooth;b.classList.toggle("active",MinkoCore.state.bluetooth);$("#bluetoothStatus").textContent=MinkoCore.state.bluetooth?"Aktiv":"Aus"}
      if(c==="dnd"){MinkoCore.state.dnd=!MinkoCore.state.dnd;b.classList.toggle("active",MinkoCore.state.dnd)}
      if(c==="dark"){MinkoCore.state.theme=MinkoCore.state.theme==="dark"?"light":"dark";MinkoThemeEngine.apply();b.classList.toggle("active",MinkoCore.state.theme==="dark")}
      MinkoCore.save();
    });
    $("#brightness").oninput=e=>{MinkoCore.state.brightness=+e.target.value;MinkoThemeEngine.apply();MinkoCore.save()};
    $("#volume").oninput=e=>{MinkoCore.state.volume=+e.target.value;MinkoCore.save()};
    document.addEventListener("click",e=>{if(!e.target.closest(".start-menu")&&!e.target.closest("#startBtn"))$("#startMenu").classList.remove("open");if(!e.target.closest(".control-center")&&!e.target.closest("#controlBtn"))$("#controlCenter").classList.remove("open");if(!e.target.closest(".notification-center")&&!e.target.closest("#taskClock"))$("#notificationCenter").classList.remove("open")});
    document.addEventListener("keydown",e=>{
      if(e.metaKey&&e.key.toLowerCase()==="k"){e.preventDefault();openGlobalSearch()}
      if(e.metaKey&&e.key.toLowerCase()==="w"){e.preventDefault();const top=$$(".os-window").sort((a,b)=>+b.style.zIndex-+a.style.zIndex)[0];if(top)MinkoWindowManager.close(top)}
    });
  }

  function openGlobalSearch(){
    const w=MinkoWindowManager.open("Systemsuche");const c=$(".window-content",w);c.innerHTML=`<div style="padding18px"><div class="start-search"><span>⌕</span><input id="globalSearchInput" placeholder="Apps und Dateien suchen"></div><div id="globalSearchResults" class="search-results" style="margin-top12px"></div></div>`;
    $("#globalSearchInput",w).oninput=e=>{const q=e.target.value.toLowerCase();const apps=appCatalog.map(x=>x[0]).filter(n=>n.toLowerCase().includes(q)).map(n=>({name:n,type:"App"}));const files=MinkoFileSystem.search(q).map(f=>({name:f.name,type:"Datei"}));const res=[...apps,...files].slice(0,12);$("#globalSearchResults",w).innerHTML=res.map(r=>`<button class="search-result" data-result="${escapeHtml(r.name)}">${escapeHtml(r.name)}<span>${r.type}</span></button>`).join("")||'<p style="color:var(--muted)">Keine Treffer</p>';$$("[data-result]",w).forEach(b=>b.onclick=()=>{if(appCatalog.some(x=>x[0]===b.dataset.result))MinkoAppManager.open(b.dataset.result);else MinkoAppManager.open("Dateimanager")})};
  }
  function openAppLibrary(){
    const w=MinkoWindowManager.open("App-Library");const c=$(".window-content",w);c.innerHTML=`<div style="padding18px"><h2>Alle Apps</h2><div class="app-grid">${appCatalog.map(([n,i])=>`<button class="pinned-app" data-app="${n}"><span class="app-icon">${i}</span><span>${n}</span></button>`).join("")}</div></div>`;$$("[data-app]",c).forEach(b=>b.onclick=()=>MinkoAppManager.open(b.dataset.app));
  }
  function showLockScreen(){
    const lock=document.createElement("div");lock.style.cssText="position:fixed;inset:0;z-index:2000;display:grid;place-items:center;background:linear-gradient(145deg,#17233a,#080b14);";lock.innerHTML=`<div style="text-align:center"><div class="setup-logo" style="margin:auto">${escapeHtml(MinkoCore.state.profile.name[0]?.toUpper()||"A")}</div><h2>${escapeHtml(MinkoCore.state.profile.name)}</h2><input id="unlockPin" type="password" placeholder="PIN eingeben" style="border-radius12px;border:0;padding14px;text-align:center"><br><button id="unlockBtn" class="btn primary" style="margin-top12px">Entsperren</button></div>`;document.body.appendChild(lock);$("#unlockBtn",lock).onclick=()=>lock.remove();
  }

  function liveClock(){
    const tick=()=>{const d=new Date(),time=d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),date=d.toLocaleDateString([],{weekday:"long",day:"numeric",month:"long"});$("#liveTime").textContent=time;$("#liveDate").textContent=date;$("#trayTime").textContent=d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});$("#trayDate").textContent=d.toLocaleDateString([],{day:"2-digit",month:"2-digit"})};
    tick();setInterval(tick,1000);setInterval(()=>{const cpu=12+Math.round(Math.random()*28),ram=38+Math.round(Math.random()*18);$("#cpuValue").textContent=cpu+"%";$("#ramValue").textContent=ram+"%"},3000);
  }

  MinkoCore.load();bindShell();setupFlow();liveClock();
  setTimeout(()=>{$("#boot").style.opacity="0";setTimeout(()=>{$("#boot").classList.add("hidden");if(MinkoCore.state.setupComplete)showDesktop();else{$("#setup").classList.remove("hidden")}},500)},900);
})();
