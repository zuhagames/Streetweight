// Language: English / Czech (Čeština). A runtime layer, so no call site has to change:
//  - CS maps the exact English text the game shows to its Czech text; TR(s) looks a string up (exact match, then a few
//    number rules, then a text that starts with a known prefix such as "Round ")
//  - say() (subtitles) goes through TR, and a MutationObserver on <body> translates the text nodes and the title,
//    placeholder, aria-label and alt attributes the game builds. The English original is kept in a WeakMap, so
//    switching back to English restores it.
//  - the language is in localStorage 'sw-lang' ('en' | 'cs'); the default is Czech for a Czech browser.
//  - a "Language" tab in Settings and an entry in the main menu switch it at once.
// Text drawn on a canvas (shop shelves, signs) stays English: only DOM text is translated.
(() => {
  if (window.TR) return;
  const KEY = 'sw-lang';
  let lang = 'en';
  try {
    const s = localStorage.getItem(KEY);
    lang = s === 'cs' || s === 'en' ? s : /^cs\b/i.test(navigator.language || '') ? 'cs' : 'en';
  } catch (_) {}
  const CS = {
    'Your player': 'Tvá postava',
    'YOUR PLAYER': 'TVÁ POSTAVA',
    Performance: 'Výkon',
    'Esport (max FPS)': 'Esport (max FPS)',
    'Potato (weak PC)': 'Brambora (slabý PC)',
    Balanced: 'Vyvážená',
    High: 'Vysoká',
    Ultra: 'Ultra',
    Dive: 'Úskok',
    Run: 'Běh',
    'Player model': 'Model postavy',
    'Callsign (shown to other players)': 'Přezdívka (vidí ji ostatní hráči)',
    'Play online': 'Hrát online',
    Story: 'Příběh',
    'Free mode': 'Volná hra',
    Contract: 'Zakázka',
    Modes: 'Závody',
    Duels: 'Souboje',
    'Private lobby': 'Soukromá hra',
    Settings: 'Nastavení',
    Back: 'Zpět',
    Achievements: 'Úspěchy',
    Continue: 'Pokračovat',
    Resume: 'Pokračovat',
    Leave: 'Odejít',
    'Leave the game': 'Opustit hru',
    'Main menu': 'Hlavní menu',
    Close: 'Zavřít',
    Language: 'Jazyk',
    English: 'English',
    Čeština: 'Čeština',
    'Could not connect. A strict router or firewall may be blocking it.':
      'Nepodařilo se připojit. Možná to blokuje přísný router nebo firewall.',
    'Building the island…': 'Stavím ostrov…',
    'Joins the closest lobby with a free place. Up to ': 'Připojí tě do nejbližší hry s volným místem. Až ',
    'No missions, no hitmen, endless ammo. The island is yours to use as you like.':
      'Žádné mise, žádní nájemní zabijáci, nekonečná munice. Ostrov je tvůj, dělej si na něm, co chceš.',
    'Your brother is gone and both bridges are closed. Eleven chapters of a crime story, with choices that follow you.':
      'Tvůj bratr zmizel a oba mosty jsou zavřené. Jedenáct kapitol kriminálního příběhu s volbami, které tě budou pronásledovat.',
    'Five tasks around town while a sniper and their partners hunt you.':
      'Pět úkolů po městě, zatímco tě loví odstřelovač a jeho parťáci.',
    'Races against computer drivers: motocross, street, supercars and Takedown.':
      'Závody proti počítačovým řidičům: motokros, silnice, supersporty a Takedown.',
    'Looks for another player for ten seconds. If nobody turns up, a bot takes the other side.':
      'Deset vteřin hledá protihráče. Když nikdo nepřijde, zaskočí bot.',
    'Share a PIN. Roam the island together or fight a duel, first to five rounds.':
      'Pošli kamarádům PIN. Projeďte spolu ostrov, nebo se utkejte v souboji na pět kol.',
    'Sound, graphics, controls, gameplay and HUD.': 'Zvuk, grafika, ovládání, hra a HUD.',
    'Pick a side mode.': 'Vyber si vedlejší režim.',
    Motocross: 'Motokros',
    'Eight laps on the dirt track against five riders. Jumps, whoops and a double.':
      'Osm kol po blátivé trati proti pěti jezdcům. Skoky, boule a dvojitý skok.',
    'Street race': 'Silniční závod',
    'Two laps of the Coast Road on sport bikes against five riders.':
      'Dvě kola po Pobřežní silnici na sportovních motorkách proti pěti jezdcům.',
    'Back to the main menu.': 'Zpět do hlavního menu.',
    'Story chapters': 'Kapitoly příběhu',
    'Jobs done': 'Splněné práce',
    'Shops robbed': 'Vyloupené obchody',
    Kills: 'Zabití',
    Deaths: 'Smrti',
    Arrests: 'Zatčení',
    'Taxi rides': 'Jízdy taxíkem',
    'Best contract': 'Nejlepší zakázka',
    'If you read this, I am late. Take the ferry. Ask Rosa at the diner.':
      'Pokud to čteš, už jsem pozdě. Jeď trajektem. Zeptej se Rosy v bufetu.',
    'Press M for the map. The star is Rosa.': 'Mapu otevřeš klávesou M. Hvězda je Rosa.',
    'Chapter ': 'Kapitola ',
    'Could not load the network library. Are you online?': 'Nepodařilo se načíst síťovou knihovnu. Jsi online?',
    Player: 'Hráč',
    'That game is full.': 'Ta hra je plná.',
    'No game with that PIN.': 'Hra s tímto PINem neexistuje.',
    'Looking for a lobby': 'Hledám hru',
    'Measuring ping': 'Měřím odezvu',
    'Joining ': 'Připojuji se k ',
    'Opening a new lobby': 'Otevírám novou hru',
    'All lobbies are busy. Try again in a moment.': 'Všechny hry jsou plné. Zkus to za chvíli.',
    'Connection error (': 'Chyba spojení (',
    'You joined ': 'Připojil ses k ',
    'This lobby is yours for now. Others will join you here.': 'Tahle hra je zatím tvoje. Ostatní se přidají.',
    'Roam the island': 'Projížďka po ostrově',
    'Duel, first to 5': 'Souboj na 5 kol',
    'Supercar race': 'Závod supersportů',
    Takedown: 'Takedown',
    'Your vehicle: ': 'Tvé vozidlo: ',
    Change: 'Změnit',
    'A duel needs at least two players.': 'Souboj potřebuje aspoň dva hráče.',
    'A race needs at least two players.': 'Závod potřebuje aspoň dva hráče.',
    'Creating the game': 'Vytvářím hru',
    'Could not create the game (': 'Hru se nepodařilo vytvořit (',
    'Free mode. No missions, no hitmen, endless ammo. ': 'Volná hra. Žádné mise, žádní zabijáci, nekonečná munice. ',
    'Looking for an opponent… ': 'Hledám soupeře… ',
    'Starting the duel': 'Začíná souboj',
    'Waiting for the host to start': 'Čekám, až hostitel spustí hru',
    You: 'Ty',
    Bot: 'Bot',
    'Someone is already driving it.': 'Už v tom někdo jede.',
    'You died': 'Zemřel jsi',
    'Buy now. B opens the shop.': 'Nakupuj. Obchod otevřeš klávesou B.',
    Earned: 'Vydělal jsi',
    'Round ': 'Kolo ',
    Nobody: 'Nikdo',
    Buy: 'Koupit',
    Fight: 'Bojovat',
    'Hold Tab for the weapon wheel.': 'Kolečko zbraní otevřeš podržením Tabu.',
    'Press M for the full map.': 'Celou mapu otevřeš klávesou M.',
    'Press B at a weapon shop to buy guns and optics.': 'U zbrojnice stiskni B a nakup zbraně a optiku.',
    'Police stars rise with what people see you do.': 'Hvězdy policie rostou podle toho, co o tobě lidé uvidí.',
    'Stand by a wall and press G to take cover.': 'Postav se ke zdi a stiskni G pro krytí.',
    'Your name': 'Tvé jméno',
    Callsign: 'Přezdívka',
    Enter: 'Enter',
    Online: 'Online',
    Offline: 'Offline',
    Arrows: 'Šipky',
    Move: 'Pohyb',
    Select: 'Vybrat',
    Esc: 'Esc',
    Map: 'Mapa',
    Players: 'Hráči',
    Stats: 'Statistiky',
    Controls: 'Ovládání',
    'Run (sprint in combat)': 'Běh (sprint v boji)',
    Shift: 'Shift',
    Jump: 'Skok',
    Space: 'Mezerník',
    Crouch: 'Dřep',
    Prone: 'Leh',
    'Take cover': 'Krýt se',
    Use: 'Použít',
    Guns: 'Zbraně',
    'Medkit, painkillers, bandage': 'Lékárnička, prášky proti bolesti, obvaz',
    Aim: 'Mířit',
    'Right mouse': 'Pravé tlačítko myši',
    Fire: 'Střílet',
    'Left mouse': 'Levé tlačítko myši',
    'Weapons and medicine': 'Zbraně a léky',
    'Weapon shop (Duel)': 'Zbrojnice (souboj)',
    'Phone: accept or decline': 'Telefon: přijmout nebo odmítnout',
    Menu: 'Menu',
    'Switch tab': 'Přepnout záložku',
    'Open map': 'Otevřít mapu',
    Ping: 'Odezva',
    Cash: 'Peníze',
    Rank: 'Pořadí',
    On: 'Zap',
    Off: 'Vyp',
    'Leaving ends your place in the online game.': 'Odchodem přijdeš o místo v online hře.',
    'Leaving returns you to the main menu.': 'Odchodem se vrátíš do hlavního menu.',
    'Private lobby with friends': 'Soukromá hra s kamarády',
    Host: 'Hostitel',
    'Start game': 'Spustit hru',
    'Waiting for the host to start.': 'Čekám, až hostitel spustí hru.',
    'Game PIN': 'PIN hry',
    'Share this PIN with your friends.': 'Pošli tenhle PIN kamarádům.',
    Join: 'Připojit se',
    'Host a game': 'Založit hru',
    'Start a game and share the PIN with friends.': 'Založ hru a pošli PIN kamarádům.',
    'Create game': 'Vytvořit hru',
    'Join with a PIN': 'Připojit se pomocí PINu',
    'Enter the 6 digits your friend shows.': 'Zadej šest číslic od kamaráda.',
    Equipped: 'Vybaveno',
    Equip: 'Vybavit',
    'Buy for ': 'Koupit za ',
    'Not enough cash': 'Nemáš dost peněz',
    'Weapon shop': 'Zbrojnice',
    Owned: 'Vlastníš',
    'Nothing in this category.': 'V téhle kategorii nic není.',
    'Incoming call': 'Příchozí hovor',
    Accept: 'Přijmout',
    Decline: 'Odmítnout',
    'Players (': 'Hráči (',
    'Team A': 'Tým A',
    'Team B': 'Tým B',
    Round: 'Kolo',
    Forward: 'Vpřed',
    Left: 'Vlevo',
    Right: 'Vpravo',
    Sprint: 'Sprint',
    'Use / enter car': 'Použít / nastoupit do auta',
    Reload: 'Přebít',
    'Switch shoulder side': 'Přepnout rameno',
    'Lean left': 'Naklonit doleva',
    'Lean right': 'Naklonit doprava',
    'Weapon wheel (hold)': 'Kolečko zbraní (podržet)',
    'AK rifle': 'Samopal AK',
    Pistol: 'Pistole',
    Shotgun: 'Brokovnice',
    'Sniper rifle': 'Odstřelovací puška',
    Medkit: 'Lékárnička',
    Painkillers: 'Prášky proti bolesti',
    Bandage: 'Obvaz',
    Holster: 'Schovat zbraň',
    'Left Shift': 'Levý Shift',
    'Right Shift': 'Pravý Shift',
    'Left Ctrl': 'Levý Ctrl',
    'Right Ctrl': 'Pravý Ctrl',
    'Left Alt': 'Levý Alt',
    'Right Alt': 'Pravý Alt',
    'Caps Lock': 'Caps Lock',
    Up: 'Nahoru',
    Down: 'Dolů',
    Backspace: 'Backspace',
    Unbound: 'Nepřiřazeno',
    'Settings reset to the defaults.': 'Nastavení vráceno na výchozí.',
    Volume: 'Hlasitost',
    'Master volume': 'Celková hlasitost',
    'Mute everything': 'Ztlumit vše',
    'Per category': 'Podle kategorií',
    'Effects (steps, impacts, doors, clicks)': 'Efekty (kroky, nárazy, dveře, cvaknutí)',
    'Weapons (shots, reloads)': 'Zbraně (výstřely, přebíjení)',
    'Vehicles (engines, horns, tyres, crashes)': 'Vozidla (motory, klaksony, pneumatiky, bouračky)',
    Sirens: 'Sirény',
    'Ambience (birds, sea, traffic, crowd)': 'Atmosféra (ptáci, moře, doprava, dav)',
    'The game has no voices or music, so there are no sliders for them. Changes apply at once, also to sounds that are playing.':
      'Hra nemá hlasy ani hudbu, takže pro ně nejsou posuvníky. Změny platí hned, i pro zvuky, které právě hrají.',
    Picture: 'Obraz',
    'Quality preset': 'Předvolba kvality',
    'Resolution scale': 'Měřítko rozlišení',
    'Draw distance': 'Dohlednost',
    'Grass density': 'Hustota trávy',
    'Field of view (base)': 'Zorné pole (základní)',
    Effects: 'Efekty',
    Shadows: 'Stíny',
    'Ambient occlusion': 'Ambientní okluze',
    'Bloom glow': 'Záře (bloom)',
    'Motion blur': 'Rozmazání pohybu',
    'Anti-aliasing (temporal)': 'Vyhlazování hran (časové)',
    Vignette: 'Vinětace',
    'Show FPS counter': 'Zobrazit počítadlo FPS',
    'Press a key (Esc cancels)': 'Stiskni klávesu (Esc zruší)',
    Mouse: 'Myš',
    'Mouse sensitivity': 'Citlivost myši',
    'Aim sensitivity (while aiming)': 'Citlivost při míření',
    'Invert mouse Y': 'Obrátit osu Y myši',
    Gamepad: 'Gamepad',
    'Gamepad stick sensitivity': 'Citlivost páček gamepadu',
    'Invert gamepad Y': 'Obrátit osu Y gamepadu',
    'Keys (click one, then press the new key)': 'Klávesy (klikni na jednu a stiskni novou)',
    'Right mouse button': 'Pravé tlačítko myši',
    'Left mouse button': 'Levé tlačítko myši',
    'Menu, back': 'Menu, zpět',
    'Key bindings reset to the defaults.': 'Klávesy vráceny na výchozí.',
    'Reset key bindings': 'Obnovit výchozí klávesy',
    'Combat and camera': 'Boj a kamera',
    'Camera shake': 'Otřesy kamery',
    'View bob on foot': 'Kývání pohledu při chůzi',
    'Dynamic field of view (sprint, driving)': 'Dynamické zorné pole (sprint, jízda)',
    'Red damage flash': 'Červený záblesk při zásahu',
    'Blood spatter': 'Cákance krve',
    'Bullet time after a dive': 'Zpomalení času po skoku',
    'Cutscene subtitles': 'Titulky ve scénkách',
    Small: 'Malé',
    Medium: 'Střední',
    Large: 'Velké',
    'Map and HUD pieces': 'Mapa a prvky HUD',
    Minimap: 'Minimapa',
    'Minimap size': 'Velikost minimapy',
    Crosshair: 'Zaměřovač',
    'Hit markers': 'Značky zásahů',
    'Message feed': 'Zprávy',
    Storage: 'Úložiště',
    'Settings are kept in this browser. Money and the story are kept separately and are not changed here.':
      'Nastavení se ukládá v tomto prohlížeči. Peníze a příběh se ukládají zvlášť a tady se nemění.',
    'Reset all settings to defaults': 'Vrátit všechno na výchozí',
    Sound: 'Zvuk',
    Graphics: 'Grafika',
    Gameplay: 'Hra',
    Profile: 'Profil',
    HUD: 'HUD',
    Touch: 'Dotyk',
    'Swapped with ': 'Prohozeno s ',
    'Touch buttons': 'Dotyková tlačítka',
    'Button size': 'Velikost tlačítek',
    'Button opacity': 'Průhlednost tlačítek',
    'Left-handed (swap stick and buttons)': 'Pro leváky (prohodit páku a tlačítka)',
    Camera: 'Kamera',
    'Camera sensitivity': 'Citlivost kamery',
    'These are kept in this browser and apply at once. S, M and L make the buttons smaller or bigger.':
      'Ukládá se v tomto prohlížeči a platí hned. S, M a L zmenší nebo zvětší tlačítka.',
    'Reset touch settings': 'Obnovit nastavení dotyku',
    'Less: ': 'Méně: ',
    'More: ': 'Více: ',
    'Hold to skip': 'Podrž pro přeskočení',
    'Turn the phone sideways for the best view.': 'Otoč telefon na šířku, bude lepší výhled.',
    'Hide in the dumpster': 'Schovat se do popelnice',
    Cover: 'Krytí',
    Gas: 'Plyn',
    Brake: 'Brzda',
    Drift: 'Smyk',
    Stunt: 'Kaskadérský kousek',
    Exit: 'Vystoupit',
    Reset: 'Obnovit',
    'Lean L': 'Náklon L',
    'Lean R': 'Náklon R',
    Sights: 'Mířidla',
    Shoulder: 'Rameno',
    Trunk: 'Kufr',
    Taxi: 'Taxi',
    Shop: 'Obchod',
    List: 'Seznam',
    Boost: 'Turbo',
    'Superman in the air': 'Superman ve vzduchu',
    'Back on the track': 'Zpět na trať',
    More: 'Víc',
    Trophies: 'Úspěchy',
    Photo: 'Foto',
    'Photo mode': 'Fotorežim',
    'Sport 600': 'Sport 600',
    'Fastest on the road': 'Nejrychlejší na silnici',
    'Naked 800': 'Naked 800',
    'Turns tighter, tops out lower': 'Líp zatáčí, nižší maximálka',
    'Built for the dirt': 'Stavěná do terénu',
    'Light Bee X': 'Light Bee X',
    'Electric, light and nimble': 'Elektrická, lehká a obratná',
    'Ultra Bee': 'Ultra Bee',
    'Electric, more punch': 'Elektrická, s větším tahem',
    Supercar: 'Supersport',
    'Fast and low': 'Rychlý a nízký',
    'Brawler GT': 'Brawler GT',
    'The heaviest thing that goes this fast': 'Nejtěžší věc, která jede takhle rychle',
    Interceptor: 'Interceptor',
    'Quick, and built to push': 'Svižný a stavěný na strkání',
    Sedan: 'Sedan',
    'The all-rounder': 'Všestranný',
    'A sedan with a bad attitude': 'Sedan se zlým výrazem',
    Van: 'Dodávka',
    'Slow, but nothing moves it': 'Pomalá, ale nic s ní nehne',
    'Dirt bikes · 3 laps': 'Terénní motorky · 3 kola',
    'Three laps of the long headland circuit against five riders. Tabletops, whoops, a step-up and two doubles.':
      'Tři kola dlouhým okruhem po mysu proti pěti jezdcům. Stolové skoky, boule, nájezd a dva dvojité skoky.',
    'Road bikes · 2 laps': 'Silniční motorky · 2 kola',
    'Two laps of the Coast Road on road bikes against five riders.':
      'Dvě kola po Pobřežní silnici na silničních motorkách proti pěti jezdcům.',
    'Supercars · 2 laps': 'Supersporty · 2 kola',
    'Two laps of the Coast Road in supercars against five drivers. A clean race: crashes only cost you time.':
      'Dvě kola po Pobřežní silnici v supersportech proti pěti řidičům. Čistý závod: bouračky tě stojí jen čas.',
    'Cars · 2 laps · contact': 'Auta · 2 kola · kontakt',
    'Two laps where contact is the point. Ram rivals into walls to wreck them: every takedown fills your boost (Shift). Wrecked cars come back a little behind.':
      'Dvě kola, kde jde o kontakt. Natlač soupeře do zdí a znič je: každý takedown ti doplní turbo (Shift). Zničená auta se vrátí kousek vzadu.',
    Diesel: 'Diesel',
    Vega: 'Vega',
    Moth: 'Moth',
    Rook: 'Rook',
    Kai: 'Kai',
    'TAKEDOWN!': 'TAKEDOWN!',
    Finished: 'V cíli',
    'You win!': 'Vyhrál jsi!',
    'You finished': 'Dojel jsi',
    '(new record)': '(nový rekord)',
    'Race again': 'Znovu',
    'Change vehicle': 'Změnit vozidlo',
    'Finish the race first. Esc: menu.': 'Nejdřív dojeď závod. Esc: menu.',
    'OFF THE TRACK · press R': 'MIMO TRAŤ · stiskni R',
    'STUCK? press R': 'UVÍZL JSI? stiskni R',
    Races: 'Závody',
    Wins: 'Výhry',
    Podiums: 'Bedny',
    'Best finish': 'Nejlepší umístění',
    'Best race': 'Nejlepší závod',
    'Best lap': 'Nejlepší kolo',
    'Best time': 'Nejlepší čas',
    Takedowns: 'Takedowny',
    'Most in one race': 'Nejvíc v jednom závodě',
    'Times wrecked': 'Zničen',
    Ghost: 'Duch',
    'Choose vehicle ▸': 'Vybrat vozidlo ▸',
    'Not raced yet': 'Ještě bez závodu',
    Best: 'Nejlepší',
    Race: 'Závod',
    'Point at a mode to see your stats. Open it to pick a vehicle.':
      'Najeď na režim a uvidíš své statistiky. Otevři ho a vyber vozidlo.',
    Vehicle: 'Vozidlo',
    'Top speed': 'Maximálka',
    Acceleration: 'Zrychlení',
    Handling: 'Ovladatelnost',
    Weight: 'Váha',
    Paint: 'Barva',
    'Race your best:': 'Závoď proti svému rekordu:',
    'Finish a race to save your first ghost': 'Dojeď závod a uložíš si prvního ducha',
    'Your stats': 'Tvé statistiky',
    'Use this vehicle ▸': 'Použít toto vozidlo ▸',
    'Start race ▸': 'Začít závod ▸',
    'Back to the city': 'Zpět do města',
    'Coast Road races': 'Závody na Pobřežní silnici',
    'Motocross park': 'Motokrosový park',
    'Lose the police first': 'Nejdřív uteč policii',
    'Not with the police on your tail.': 'Ne, když máš na zádech policii.',
    'Win $': 'Výhra $',
    'Race winnings: $': 'Výhra ze závodu: $',
    'Hill Circuit': 'Horský okruh',
    'HILL CIRCUIT': 'HORSKÝ OKRUH',
    Sprint: 'Běh',
    'Hip fire': 'Střelba z boku',
    none: 'žádná',
    'Win a race.': 'Vyhraj závod.',
    'Win a race on a bike.': 'Vyhraj závod na motorce.',
    'Win a race in a car.': 'Vyhraj závod v autě.',
    'Finish on the podium 3 times.': 'Dojeď na stupních vítězů 3×.',
    'Finish 10 races.': 'Dojeď 10 závodů.',
    'Win 10 races.': 'Vyhraj 10 závodů.',
    'Lose a five-star police search.': 'Unikni policii při pěti hvězdách.',
    'Reach five wanted stars.': 'Získej pět hvězd pronásledování.',
    'Ride 10 km on a bike.': 'Ujeď 10 km na motorce.',
    'Drive 100 km in total.': 'Ujeď celkem 100 km.',
    'Drive 10 km in total.': 'Ujeď celkem 10 km.',
    'Take down your first target.': 'Sundej svůj první cíl.',
    'Take down 25 people.': 'Sundej 25 lidí.',
    'Take down 100 people.': 'Sundej 100 lidí.',
    'Finish a job, a fare or a robbery.': 'Dokonči zakázku, jízdu nebo loupež.',
    'Finish 10 jobs.': 'Dokonči 10 zakázek.',
    'Get into a vehicle.': 'Nastup do vozidla.',
    'Get into 15 vehicles.': 'Nastup do 15 vozidel.',
    'Buy a part in the mod shop.': 'Kup díl v tuningu.',
    'Buy 6 parts in the mod shop.': 'Kup 6 dílů v tuningu.',
    'Earn $10,000 in total.': 'Vydělej celkem $10 000.',
    'Survive 2 minutes at 4 stars in a Heat Run.': 'Přežij 2 minuty na 4 hvězdách v Heat Runu.',
    'Survive 5 minutes at 5 stars in a Heat Run.': 'Přežij 5 minut na 5 hvězdách v Heat Runu.',
    'Score 5000 in a Stunt Run.': 'Získej 5000 bodů ve Stunt Runu.',
    'Reach a x8 combo in a Stunt Run.': 'Dosáhni komba ×8 ve Stunt Runu.',
    'Complete a daily challenge.': 'Splň denní výzvu.',
    'Complete 10 daily challenges.': 'Splň 10 denních výzev.',
    'Win 2 races': 'Vyhraj 2 závody',
    'Finish 3 races': 'Dojeď 3 závody',
    'Finish on the podium in a race': 'Dojeď v závodě na stupních vítězů',
    'Drive 10 km on a bike': 'Ujeď 10 km na motorce',
    'Drive 5 km in any vehicle': 'Ujeď 5 km v libovolném vozidle',
    'Do 3 jobs': 'Udělej 3 zakázky',
    'Take down 8 people': 'Sundej 8 lidí',
    'Earn $2,000': 'Vydělej $2 000',
    'Get into 5 vehicles': 'Nastup do 5 vozidel',
    'Reach 3 wanted stars': 'Získej 3 hvězdy pronásledování',
    'Buy a part in the mod shop': 'Kup díl v tuningu',
    'Free mode only. Start at a fixed wanted level and survive as long as you can. Busted or dead ends the run.':
      'Jen volná hra. Začni na pevné úrovni pronásledování a přežij co nejdéle. Dopadení nebo smrt jízdu ukončí.',
    'none yet': 'zatím nic',
    English: 'Angličtina',
    'Stop the run': 'Ukončit jízdu',
    BUSTED: 'CHYCEN',
    'Gas / brake': 'Plyn / brzda',
    Steer: 'Řízení',
    Handbrake: 'Ruční brzda',
    'Get up': 'Vstát',
    'RACE MODES': 'ZÁVODNÍ REŽIMY',
    'ZÁVOD MODES': 'REŽIMY ZÁVODŮ',
    Maximálka: 'Max. rychlost',
    'Race modes': 'Závodní režimy',
    'R: back on the track': 'R: zpět na trať',
    'Reset: back on the track': 'Reset: zpět na trať',
    'Boost button': 'Tlačítko boostu',
    'Shift: boost': 'Shift: boost',
    'Cars · 3 laps · hills': 'Auta · 3 kola · kopce',
    'Three laps against five drivers: along the coast, up Lookout Drive to the summit, round the turning circle and back down, then home through town. Climbs, hairpins and a fast run down.':
      'Tři kola proti pěti řidičům: podél pobřeží, nahoru Vyhlídkovou ulicí na vrchol, kolem obratiště a zpět dolů, pak domů městem. Stoupání, serpentiny a rychlý sjezd.',
    'Bridge Sprint': 'Sprint přes most',
    'Cars · time trial': 'Auta · na čas',
    'Just you against the clock and your ghost. Run the north-west coast, take the corner onto the Vista Real Bridge and cross it to the end of the deck. Nobody to race, nobody to blame.':
      'Jen ty proti času a svému duchovi. Projeď severozápadní pobřeží, zahni na most Vista Real a přejeď ho až na konec. Není s kým závodit, není koho vinit.',
    'Not during a race.': 'Ne během závodu.',
    'Heat Run is only in Free mode.': 'Heat Run je jen ve volné hře.',
    'Not right now.': 'Teď ne.',
    'Heat Run:': 'Heat Run:',
    'Heat Run': 'Heat Run',
    Survived: 'Přežil jsi',
    'Heat Run over': 'Heat Run skončil',
    'New best:': 'Nový rekord:',
    'Best at': 'Nejlepší při',
    'Stop the Heat Run first.': 'Nejdřív ukonči Heat Run.',
    'Stunt Run is only in Free mode.': 'Stunt Run je jen ve volné hře.',
    'Get on a bike first.': 'Nejdřív nasedni na motorku.',
    'Stunt Run: 2 minutes. Land jumps in a row for a bigger combo.':
      'Stunt Run: 2 minuty. Dopadej skoky za sebou pro větší kombo.',
    'Stunt Run': 'Stunt Run',
    'Crash! -': 'Havárie! -',
    'The combo chain is lost.': 'Řetěz komba je pryč.',
    'Combo x': 'Kombo x',
    'Stunt Run over': 'Stunt Run skončil',
    Level: 'Úroveň',
    'You reached a new level': 'Dosáhl jsi nové úrovně',
    None: 'Žádný',
    Warm: 'Teplý',
    Cold: 'Studený',
    Vintage: 'Retro',
    'Field of view': 'Zorné pole',
    Brightness: 'Jas',
    'Take picture': 'Vyfotit',
    'WASD move, mouse look, Q/E down/up, Shift faster, Space picture, H hide panel, P or Esc leave':
      'WASD pohyb, myš rozhled, Q/E dolů/nahoru, Shift rychleji, mezerník foto, H skrýt panel, P nebo Esc odejít',
    Panel: 'Panel',
    'Could not save the picture': 'Fotku se nepodařilo uložit',
    Saved: 'Uloženo',
    'Win a race.': 'Vyhraj závod.',
    'Win a race on a bike.': 'Vyhraj závod na motorce.',
    'Win a race in a car.': 'Vyhraj závod v autě.',
    'Finish on the podium 3 times.': 'Dojeď 3x na bedně.',
    'Finish 10 races.': 'Dojeď 10 závodů.',
    'Win 10 races.': 'Vyhraj 10 závodů.',
    'Lose a five-star police search.': 'Uteč policii s pěti hvězdami.',
    'Reach five wanted stars.': 'Získej pět hvězd pátrání.',
    'Ride 10 km on a bike.': 'Najeď 10 km na motorce.',
    'Drive 100 km in total.': 'Najeď celkem 100 km.',
    'Drive 10 km in total.': 'Najeď celkem 10 km.',
    'Take down your first target.': 'Sundej svůj první cíl.',
    'Take down 25 people.': 'Sundej 25 lidí.',
    'Take down 100 people.': 'Sundej 100 lidí.',
    'Finish a job, a fare or a robbery.': 'Dokonči práci, jízdu nebo loupež.',
    'Finish 10 jobs.': 'Dokonči 10 prací.',
    'Get into a vehicle.': 'Nastup do vozidla.',
    'Get into 15 vehicles.': 'Nastup do 15 vozidel.',
    'Buy a part in the mod shop.': 'Kup díl v tuningové dílně.',
    'Buy 6 parts in the mod shop.': 'Kup 6 dílů v tuningové dílně.',
    'Earn $10,000 in total.': 'Vydělej celkem 10 000 $.',
    'Survive 2 minutes at 4 stars in a Heat Run.': 'Přežij 2 minuty na 4 hvězdách v Heat Runu.',
    'Survive 5 minutes at 5 stars in a Heat Run.': 'Přežij 5 minut na 5 hvězdách v Heat Runu.',
    'Score 5000 in a Stunt Run.': 'Získej 5000 bodů ve Stunt Runu.',
    'Reach a x8 combo in a Stunt Run.': 'Dosáhni komba x8 ve Stunt Runu.',
    'Complete a daily challenge.': 'Splň denní výzvu.',
    'Complete 10 daily challenges.': 'Splň 10 denních výzev.',
    'First Win': 'První výhra',
    'Two Wheels Good': 'Dvě kola jsou super',
    'Four Wheels Better': 'Čtyři kola jsou lepší',
    'Regular on the Podium': 'Stálý host na bedně',
    'Race Fan': 'Fanoušek závodů',
    Champion: 'Šampion',
    'Ghost in the City': 'Duch ve městě',
    'Most Wanted': 'Nejhledanější',
    'Wind in Your Face': 'Vítr ve vlasech',
    'Long Haul': 'Dlouhá cesta',
    'Getting Around': 'Pohyb po městě',
    'First Blood': 'První krev',
    'Hard Case': 'Tvrďák',
    'Legend of the Block': 'Legenda čtvrti',
    'Odd Job': 'Příležitostná práce',
    'Working Man': 'Pracant',
    'Behind the Wheel': 'Za volantem',
    Joyrider: 'Rychlá jízda',
    'Tuned Up': 'Vytuněno',
    Gearhead: 'Závislák na autech',
    'Big Earner': 'Velký výdělek',
    'Cold Nerves': 'Ledové nervy',
    Untouchable: 'Nedotknutelný',
    'Air Show': 'Letecká show',
    'Combo King': 'Král komba',
    'Daily Grind': 'Denní dřina',
    'Creature of Habit': 'Otrok zvyku',
    'Achievement unlocked': 'Úspěch odemčen',
    'Achievement:': 'Úspěch:',
    'Win 2 races': 'Vyhraj 2 závody',
    'Finish 3 races': 'Dojeď 3 závody',
    'Finish on the podium in a race': 'Dojeď na bedně',
    'Drive 10 km on a bike': 'Najeď 10 km na motorce',
    'Drive 5 km in any vehicle': 'Najeď 5 km v libovolném vozidle',
    'Do 3 jobs': 'Udělej 3 práce',
    'Take down 8 people': 'Sundej 8 lidí',
    'Earn $2,000': 'Vydělej 2 000 $',
    'Get into 5 vehicles': 'Nastup do 5 vozidel',
    'Reach 3 wanted stars': 'Získej 3 hvězdy pátrání',
    'Daily challenge done': 'Denní výzva splněna',
    'Daily:': 'Denní výzva:',
    "Today's challenges": 'Dnešní výzvy',
    'New challenges in': 'Nové výzvy za',
    '. Progress counts while you play.': '. Postup se počítá při hraní.',
    'Done.': 'Hotovo.',
    'Reward $': 'Odměna $',
    Unlocked: 'Odemčeno',
    'Free mode only. Start at a fixed wanted level and survive as long as you can. Busted or dead ends the run.':
      'Jen ve volné hře. Začni na pevné úrovni pátrání a přežij co nejdéle. Zatčení nebo smrt ukončí jízdu.',
    Running: 'Běží',
    Start: 'Start',
    'Best:': 'Rekord:',
    'Cannot start': 'Nelze spustit',
    'Not available right now.': 'Teď není k dispozici.',
    'Stop the run': 'Ukončit jízdu',
    'Free mode, on a bike. 2 minutes: land jumps in a row for a combo up to x8. A crash loses the chain.':
      'Volná hra, na motorce. 2 minuty: dopadej skoky za sebou pro kombo až x8. Havárie řetěz přeruší.',
    'Stunt Run: start': 'Stunt Run: start',
    'Ready.': 'Připraveno.',
    'Best scores': 'Nejlepší skóre',
    'Your unlocks and the three daily challenges.': 'Tvé odemčené úspěchy a tři denní výzvy.',
    'Harbor Garage': 'Garáž v přístavu',
    'Headland Garage': 'Garáž na mysu',
    'PAINT · TUNING · REPAIR': 'LAK · TUNING · OPRAVY',
    Engine: 'Motor',
    Stock: 'Sériový',
    'Street tune': 'Městské ladění',
    'Sport tune': 'Sportovní ladění',
    'Race engine': 'Závodní motor',
    'Factory power.': 'Tovární výkon.',
    '+12 % power, +4 % top speed.': '+12 % výkon, +4 % maximálka.',
    '+25 % power, +8 % top speed.': '+25 % výkon, +8 % maximálka.',
    '+40 % power, +13 % top speed.': '+40 % výkon, +13 % maximálka.',
    Brakes: 'Brzdy',
    'Street pads': 'Městské destičky',
    'Sport brakes': 'Sportovní brzdy',
    'Race brakes': 'Závodní brzdy',
    'Factory brakes.': 'Tovární brzdy.',
    '20 % harder braking.': 'O 20 % silnější brzdění.',
    '40 % harder braking.': 'O 40 % silnější brzdění.',
    '65 % harder braking.': 'O 65 % silnější brzdění.',
    'Tyres & suspension': 'Pneumatiky a podvozek',
    'Street tyres': 'Městské pneumatiky',
    'Sport set-up': 'Sportovní nastavení',
    'Race set-up': 'Závodní nastavení',
    'Factory grip.': 'Tovární přilnavost.',
    '12 % more grip.': 'O 12 % lepší přilnavost.',
    '25 % more grip.': 'O 25 % lepší přilnavost.',
    '40 % more grip.': 'O 40 % lepší přilnavost.',
    Armour: 'Pancéřování',
    'Light plating': 'Lehké pláty',
    'Heavy plating': 'Těžké pláty',
    Armoured: 'Obrněno',
    'Factory body.': 'Tovární karoserie.',
    'Takes 20 % less damage.': 'Dostává o 20 % menší poškození.',
    'Takes 40 % less damage.': 'Dostává o 40 % menší poškození.',
    'Takes 58 % less damage.': 'Dostává o 58 % menší poškození.',
    'Racing red': 'Závodní červená',
    'Sunset orange': 'Oranžová západu slunce',
    'Taxi yellow': 'Taxi žlutá',
    Lime: 'Limetková',
    'Forest green': 'Lesní zelená',
    Teal: 'Modrozelená',
    'Sky blue': 'Nebeská modř',
    'Royal blue': 'Královská modř',
    Purple: 'Fialová',
    'Hot pink': 'Zářivě růžová',
    'Pearl white': 'Perlová bílá',
    Silver: 'Stříbrná',
    Gunmetal: 'Kovová šeď',
    'Midnight black': 'Půlnoční černá',
    Burgundy: 'Vínová',
    Copper: 'Měděná',
    Gloss: 'Lesk',
    Metallic: 'Metalíza',
    Matte: 'Mat',
    Chrome: 'Chrom',
    'Police cruiser': 'Policejní auto',
    Motorbike: 'Motorka',
    Car: 'Auto',
    Repair: 'Oprava',
    'Full repair': 'Kompletní oprava',
    'Body, glass, wheels and engine as new. Your paint and upgrades stay.':
      'Karoserie, sklo, kola i motor jako nové. Barva a vylepšení zůstanou.',
    'Repair for $': 'Opravit za $',
    Repaired: 'Opraveno',
    'A full respray in': 'Celý nástřik barvou',
    Finish: 'Povrch',
    'Factory clear coat.': 'Tovární lak.',
    'Metal flake in the paint.': 'Kovové třpytky v laku.',
    'No shine at all.': 'Žádný lesk.',
    'A mirror.': 'Jako zrcadlo.',
    Free: 'Zdarma',
    Apply: 'Použít',
    Fit: 'Namontovat',
    Fitted: 'Namontováno',
    'The garage could not be saved: browser storage is full or blocked.':
      'Garáž se nepodařilo uložit: úložiště prohlížeče je plné nebo zablokované.',
    Park: 'Zaparkovat',
    'Park the': 'Zaparkovat',
    'A stolen police car cannot be kept here.': 'Ukradené policejní auto tu nejde nechat.',
    'Repair it at Island Customs first.': 'Nejdřív ho oprav v Island Customs.',
    'The garage is full: take a vehicle out first.': 'Garáž je plná: nejdřív nějaké vozidlo vyvez.',
    'Kept with its paint and upgrades. Bring it out at any garage.':
      'Uloženo i s barvou a vylepšeními. Vyzvedneš ho v kterékoli garáži.',
    'Park it': 'Zaparkovat',
    'Your vehicles': 'Tvá vozidla',
    'Park or leave your current vehicle first.': 'Nejdřív zaparkuj nebo opusť současné vozidlo.',
    Bike: 'Motorka',
    'Take it out': 'Vyvést',
    'Garage: park it': 'Garáž: zaparkovat',
    Garage: 'Garáž',
    'Put that away, please.': 'Schovej to, prosím.',
    'Keep that holstered, sir.': 'Nechte to v pouzdře, pane.',
    'Easy with that, sir.': 'Pozor s tím, pane.',
    'Police! Out of there, now!': 'Policie! Okamžitě vylezte!',
    'Nothing in here.': 'Tady nic není.',
    'Police! Drop your weapon!': 'Policie! Zahoďte zbraň!',
    'Police! Stop right there!': 'Policie! Stůjte!',
    'Last warning! Put it down and show your hands!': 'Poslední varování! Odhoďte to a ukažte ruce!',
    "Hands up! Don't move!": 'Ruce vzhůru! Nehýbat se!',
    'Clean. Move along.': 'Čisto. Pokračujte.',
    'Hidden. Stay quiet, F to get out.': 'Ukrytý. Buď zticha, F pro výstup.',
    'Police are shooting at you': 'Policie na tebe střílí',
    'Police have seen you': 'Policie tě viděla',
    Hidden: 'Ukrytý',
    'Police are searching': 'Policie pátrá',
    'Wanted:': 'Hledaný:',
    'You flew through the windshield!': 'Proletěl jsi čelním sklem!',
    'Too fast to jump in.': 'Moc rychle na nastoupení.',
    'You bailed out at speed.': 'Vyskočil jsi za jízdy.',
    'No car nearby.': 'Poblíž žádné auto.',
    'Go to the rear of the car.': 'Jdi dozadu k autu.',
    'Your weapon is in another car.': 'Tvoje zbraň je v jiném autě.',
    'Weapon taken out of the trunk (holstered).': 'Zbraň vyndána z kufru (schovaná).',
    'Weapon locked in the trunk. Police will not find it on you.': 'Zbraň zamčená v kufru. Policie ji u tebe nenajde.',
    'Police units are on the way.': 'Policejní hlídky jsou na cestě.',
    'Hit by a car!': 'Srazilo tě auto!',
    'A front tyre burst!': 'Praskla přední pneumatika!',
    'The front wheel is bent.': 'Přední kolo je ohnuté.',
    'A rear tyre burst!': 'Praskla zadní pneumatika!',
    'The rear wheel is bent.': 'Zadní kolo je ohnuté.',
    'A front wheel came off!': 'Utrhlo se přední kolo!',
    'A rear wheel came off!': 'Utrhlo se zadní kolo!',
    'The engine is dead.': 'Motor je mrtvý.',
    'The engine is damaged.': 'Motor je poškozený.',
    'The blast threw you down!': 'Výbuch tě porazil!',
    'The car is on fire! Get out!': 'Auto hoří! Vystup!',
    'There is nothing left of it but a burnt wreck.': 'Zbyl z něj jen spálený vrak.',
    'Your weapon is in the trunk.': 'Tvoje zbraň je v kufru.',
    'None left.': 'Žádné nezbyly.',
    'You are fine.': 'Jsi v pořádku.',
    'F get off  |  Shift wheelie / trick  |  in the air: W/S flip, A/D spin':
      'F sesednout  |  Shift kolečko / trik  |  ve vzduchu: W/S salto, A/D rotace',
    'F get out  |  T glovebox  |  Space handbrake': 'F vystoupit  |  T přihrádka  |  mezerník ruční brzda',
    'F get out': 'F vystoupit',
    '(too fast to enter)': '(moc rychle na nastoupení)',
    'F hide in the dumpster': 'F schovat se do popelnice',
    'T take the weapon out of the trunk': 'T vyndat zbraň z kufru',
    'You hit the obstacle hard.': 'Tvrdě ses praštil o překážku.',
    'You tripped!': 'Zakopl jsi!',
    'Hiding in a dumpster.': 'Schovaný v popelnici.',
    'Hanging, press Space': 'Visíš, stiskni mezerník',
    'Dead, press Space': 'Mrtvý, stiskni mezerník',
    Health: 'Zdraví',
    Driving: 'Řídíš',
    'In cover': 'V krytu',
    Vaulting: 'Přeskakuješ',
    Climbing: 'Šplháš',
    Falling: 'Padáš',
    'Out of breath': 'Bez dechu',
    Standing: 'Stojíš',
    Crouched: 'V dřepu',
    Holstered: 'Zbraň schovaná',
    'Weapon in trunk': 'Zbraň v kufru',
    Pain: 'Bolest',
    Rifle: 'Puška',
    SMG: 'SMG',
    'You do not own the ': 'Nevlastníš zbraň ',
    'No ammo left for the ': 'Nezbyla munice do zbraně ',
    'Only a pistol or an SMG can be fired from a car.': 'Z auta se dá střílet jen z pistole nebo SMG.',
    'Out of ammo.': 'Došla munice.',
    'Ammo +': 'Munice +',
    Sniper: 'Odstřelovač',
    'Press 4 for the SMG or 2 for the pistol to shoot from the car.':
      'Stiskni 4 pro SMG nebo 2 pro pistoli a střílej z auta.',
    'Press 2 for the pistol to shoot from the car.': 'Stiskni 2 pro pistoli a střílej z auta.',
    'Lower your weapon!': 'Spusťte zbraň!',
    'Moving, cover me!': 'Přesouvám se, kryjte mě!',
    'I am flanking left!': 'Obcházím zleva!',
    'Flanking, keep him down!': 'Obcházím, držte ho dole!',
    'Covering fire!': 'Krycí palba!',
    'Suppressing, go go!': 'Potlačuju palbou, jděte, jděte!',
    'Keep his head down!': 'Držte mu hlavu dole!',
    'Something moved in the back seat.': 'Na zadním sedadle se něco pohnulo.',
    'A man rose from the back seat. Head shot.': 'Muž se zvedl ze zadního sedadla. Střela do hlavy.',
    'Got the man in the back seat through the glass.': 'Chlapa na zadním sedadle jsi dostal přes sklo.',
    'One of the hunters is down.': 'Jeden z lovců je dole.',
    'The engine is flooded.': 'Motor je zaplavený.',
    'Stand or walk to get in.': 'Pro nastoupení stůj nebo choď.',
    'The car moved away.': 'Auto odjelo.',
    'A bike has no glovebox.': 'Motorka nemá přihrádku.',
    'You jumped off at speed.': 'Seskočil jsi za jízdy.',
    'Splash! The bike is back at its spot.': 'Šplouch! Motorka je zpátky na svém místě.',
    'You came off the bike!': 'Spadl jsi z motorky!',
    'Shift: wheelie on the ground, superman in the air.  In the air: A/D steer, W/S flip.':
      'Shift: kolečko na zemi, superman ve vzduchu.  Ve vzduchu: A/D zatáčení, W/S salto.',
    'A Sur-Ron rider wiped you out! Watch the pavement.': 'Jezdec na Sur-Ronu tě smetl! Pozor na chodník.',
    'A scooter took you down!': 'Skútr tě porazil!',
    'It is locked.': 'Je zamčeno.',
    'Break into the car': 'Vloupat se do auta',
    'Walk away (Esc)': 'Odejít (Esc)',
    'Pick the lock —': 'Páčení zámku —',
    'PICK  (Space)': 'PÁČIT  (mezerník)',
    'Set the pin': 'Nastav kolík',
    'Kill the immobiliser': 'Vyřaď imobilizér',
    'The alarm is still going. Wait a moment.': 'Alarm stále houká. Chvíli počkej.',
    'The alarm is going off!': 'Spustil se alarm!',
    'Engine running.': 'Motor běží.',
    'Your last pick snapped.': 'Tvůj poslední paklíč se zlomil.',
    'Break-in abandoned.': 'Vloupání přerušeno.',
    'Press when the needle is in the green. Pin': 'Stiskni, když je ručička v zelené. Kolík',
    'Enter the arrows in order (W A S D / arrows / buttons).': 'Zadej šipky popořadě (W A S D / šipky / tlačítka).',
    'Too slow.': 'Moc pomalu.',
    'Gamepad connected': 'Gamepad připojen',
    'Gamepad disconnected': 'Gamepad odpojen',
    'Money could not be saved: browser storage is full or blocked.':
      'Peníze se nepodařilo uložit: úložiště prohlížeče je plné nebo zablokované.',
    'Hot meal': 'Teplé jídlo',
    'Coffee and a bun': 'Káva a bábovka',
    'A drink and a steak': 'Drink a steak',
    Sandwich: 'Sendvič',
    Snacks: 'Pochutiny',
    'Full treatment': 'Kompletní ošetření',
    Doctor: 'Doktor',
    Robbery: 'Loupež',
    'Keep your gun on the clerk': 'Drž zbraň namířenou na prodavače',
    'Aim at the clerk to hurry them up': 'Zamiř na prodavače, ať si pohne',
    Clerk: 'Prodavač',
    'That is all of it. Please go!': 'To je všechno. Prosím, jděte!',
    'Take it, just take it!': 'Vezměte si to, jen to vezměte!',
    'The till is empty, I swear.': 'Pokladna je prázdná, přísahám.',
    'You people already cleaned me out!': 'Už jste mě vyřídili!',
    'Please, do not shoot!': 'Prosím, nestřílejte!',
    'Okay, okay! I am opening it!': 'Dobře, dobře! Otevírám to!',
    'Do not hurt me!': 'Neubližujte mi!',
    'Quick to draw. Fires from a car.': 'Rychle se tasí. Střílí se s ní i z auta.',
    'Short bursts, works one-handed from a car.': 'Krátké dávky, z auta jde jednou rukou.',
    'Ends arguments across a counter.': 'Ukončí hádku přes pult.',
    'Hits hard at any street distance.': 'Tvrdě zasáhne na jakoukoli uliční vzdálenost.',
    'Bolt action with a real scope.': 'Opakovací puška se skutečným dalekohledem.',
    'Not enough money.': 'Nemáš dost peněz.',
    Weapons: 'Zbraně',
    Ammo: 'Munice',
    Medicine: 'Léky',
    'Restores full health.': 'Obnoví celé zdraví.',
    'Stops the limp for a while.': 'Na chvíli zastaví kulhání.',
    'A quick patch.': 'Rychlá záplata.',
    'You have': 'Máš',
    'Dutch, under the counter': 'Dutch, pod pultem',
    'The dealer is getting ready.': 'Dealer se chystá.',
    'Hot parcel': 'Horký balík',
    'Take this parcel across town. Do not open it and do not be late.':
      'Odvez tenhle balík přes město. Neotvírej ho a nezpozdi se.',
    'Deliver the parcel': 'Doruč balík',
    'Bakery rounds': 'Pekárenský okruh',
    'Three orders, still warm. Honest work for a change.': 'Tři objednávky, ještě teplé. Pro změnu poctivá práce.',
    'Deliver the orders': 'Doruč objednávky',
    'Order delivered.': 'Objednávka doručena.',
    'Car to order': 'Auto na objednávku',
    'A client wants that exact car. Bring it to the warehouse in one piece.':
      'Klient chce přesně to auto. Přiveď ho do skladu vcelku.',
    'Drive it to the warehouse, gently': 'Odvez ho do skladu, opatrně',
    'Steal the marked car': 'Ukradni označené auto',
    'The car is gone.': 'Auto je pryč.',
    'Clear them out': 'Vyčisti to tam',
    'A crew is sitting on something of mine. Make them leave. All of them.':
      'Parta sedí na něčem, co patří mně. Vyžeň je. Všechny.',
    'Take out the crew': 'Vyřaď partu',
    "Go to the crew's spot": 'Jdi na místo party',
    'You left the area.': 'Opustil jsi oblast.',
    'Till job': 'Práce s pokladnou',
    'That shop owes me. Empty the till, lose the police, then we split it. You keep the till.':
      'Ten obchod mi dluží. Vybrakuj pokladnu, uteč policii a rozdělíme se. Pokladna je tvoje.',
    'Lose the police': 'Uteč policii',
    Rob: 'Vyloupit',
    'Collect a debt': 'Vymož dluh',
    'Somebody in town owes me money. Point a gun at them until they remember.':
      'Někdo ve městě mi dluží peníze. Míř na něj zbraní, dokud si nevzpomene.',
    'Get away': 'Zmiz',
    'Catch them and aim at them': 'Dopadni ho a zamiř na něj',
    'Find the debtor': 'Najdi dlužníka',
    'Dead people do not pay.': 'Mrtví neplatí.',
    Debtor: 'Dlužník',
    'All right! Here, that is everything!': 'Dobře! Tady, to je všechno!',
    'The debtor got away.': 'Dlužník utekl.',
    '"Hey! Wrong place, friend!"': '„Hej! Špatné místo, kámo!“',
    'Nothing for you right now. Come back later.': 'Pro tebe teď nic nemám. Přijď později.',
    Contact: 'Kontakt',
    'Job started:': 'Práce zahájena:',
    Pay: 'Odměna',
    Reputation: 'Reputace',
    'You were killed.': 'Byl jsi zabit.',
    'You were arrested.': 'Byl jsi zatčen.',
    'Taxi shift over.': 'Směna taxíkem skončila.',
    Passenger: 'Pasažér',
    'Watch the road!': 'Dávej pozor na silnici!',
    'Are you even licensed?': 'Máš vůbec řidičák?',
    'My neck!': 'Moje záda!',
    'Take me home, please.': 'Odvezte mě domů, prosím.',
    'To this address, quickly!': 'Na tuhle adresu, rychle!',
    'Nice day for a ride.': 'Hezký den na projížďku.',
    'Drive to the address and stop': 'Dojeď na adresu a zastav',
    'Pick up the passenger': 'Vyzvedni pasažéra',
    'End the taxi shift': 'Ukonči směnu taxíkem',
    'Start a taxi shift': 'Začni směnu taxíkem',
    'Buy from': 'Koupit od',
    'Quit the job': 'Ukončit práci',
    'You backed out.': 'Vycouval jsi.',
    Ask: 'Zeptat se',
    'Bail: $': 'Kauce: $',
    'Hospital bill: $': 'Účet z nemocnice: $',
    '. Interested?': '. Zájem?',
    'Dead drop': 'Schránka',
    'Pick up the envelope': 'Vyzvedni obálku',
    'Phone line': 'Telefonní linka',
    'Plant the bug at the junction box': 'Nainstaluj štěnici u rozvodné skříně',
    Photographs: 'Fotografie',
    'Photograph the target from the spot': 'Vyfoť cíl z určeného místa',
    Safe: 'Trezor',
    'Crack the safe. They will hear it': 'Vypáč trezor. Uslyší to',
    Meeting: 'Schůzka',
    'Wait for the contact': 'Počkej na kontakt',
    Evidence: 'Důkaz',
    'Burn the ledger': 'Spal účetní knihu',
    'Five tasks. They already know you are here.': 'Pět úkolů. Už vědí, že jsi tady.',
    'Way out': 'Cesta ven',
    'Get to the boat': 'Dostaň se k lodi',
    'You made it to the boat.': 'Došel jsi k lodi.',
    Tasks: 'Úkoly',
    'Hunters down': 'Lovci poraženi',
    Time: 'Čas',
    'The lid flies open.': 'Víko se otevře.',
    'Hunter in the open': 'Lovec na otevřeném prostranství',
    'Sniper down': 'Odstřelovač padl',
    'Hunter down': 'Lovec padl',
    'They got you.': 'Dostali tě.',
    'Arrested. They will find you in a cell.': 'Zatčen. Najdou tě v cele.',
    'Stay still': 'Zůstaň stát',
    Rosa: 'Rosa',
    'Hello.': 'Dobrý den.',
    Leo: 'Leo',
    Splash: 'Šplouch',
    'Stunt park': 'Kaskadérský park',
    'Big jump': 'Velký skok',
    'Motocross track': 'Motokrosová trať',
    'Gull MX Park': 'Gull MX Park',
    'Gull MX circuit': 'Okruh Gull MX',
    'Enduro trail': 'Enduro stezka',
    'MX paddock': 'MX depo',
    'The host starts the next race': 'Hostitel spustí další závod',
    'Hold Tab for the weapon wheel': 'Kolečko zbraní otevřeš podržením Tabu',
    'Errand Man': 'Poslíček',
    Associate: 'Společník',
    Soldier: 'Voják',
    Capo: 'Capo',
    Underboss: 'Podšéf',
    Harbourmaster: 'Správce přístavu',
    'Play the story again from the start': 'Hrát příběh znovu od začátku',
    'Start the story again? Your money stays, the story and choices begin anew.':
      'Začít příběh znovu? Peníze ti zůstanou, příběh a volby začnou nanovo.',
    'Yes, from the beginning': 'Ano, od začátku',
    'No, keep this ending': 'Ne, nech tenhle konec',
    '(continue)': '(pokračovat)',
    '(story)': '(příběh)',
    'You failed.': 'Selhal jsi.',
    'Retry from the checkpoint': 'Zkusit znovu od kontrolního bodu',
    'Not now': 'Teď ne',
    Promoted: 'Povýšen',
    Chapter: 'Kapitola',
    'Pay $': 'Odměna $',
    'Rank:': 'Hodnost:',
    'Next: "': 'Další: „',
    '" - ask': '“ – zeptej se',
    'The story is over. Side jobs go on. Rosa can start it again.':
      'Příběh skončil. Vedlejší práce pokračují. Rosa ti ho může pustit znovu.',
    'Gull Island': 'Ostrov Gull',
    'Two bridges closed. One ferry. A suit that does not belong.':
      'Dva zavřené mosty. Jeden trajekt. Oblek, který sem nepatří.',
    'The last ferry of the day. The only ferry of the day.': 'Poslední trajekt dne. Jediný trajekt dne.',
    'My brother sent a ticket and four words. I came to hear the rest.':
      'Bratr mi poslal lístek a čtyři slova. Přijel jsem si poslechnout zbytek.',
    'Continue "': 'Pokračovat: „',
    '": talk to': '“ – promluv si s',
    "We're closed.": 'Máme zavřeno.',
    'The door was open.': 'Dveře byly otevřené.',
    'The door has been lying to people since March.': 'Ty dveře lžou lidem od března.',
    'My brother sent me a ferry ticket. On the back: "Ask Rosa."':
      'Bratr mi poslal lístek na trajekt. Vzadu: „Zeptej se Rosy.“',
    '"Ask Rosa, please." Vic was always polite when he was about to ruin your week.':
      '„Zeptej se Rosy, prosím.“ Vic býval vždycky zdvořilý, než ti zničil týden.',
    'Where is he?': 'Kde je?',
    'Gone. Two days later they closed both bridges. "Repairs." Nobody has seen a repair truck.':
      'Pryč. O dva dny později zavřeli oba mosty. „Opravy.“ Opravářské auto tu nikdo neviděl.',
    'You have his chin. He never said you had his chin.': 'Máš jeho bradu. Nikdy neřekl, že máš jeho bradu.',
    'I assess losses for a living. Tell me what he lost.': 'Odhaduju ztráty jako povolání. Řekni mi, o co přišel.',
    "Nine thousand dollars of somebody else's money, and his seat at the table. The somebody sits in a church. He thinks God owes him a favour.":
      'O devět tisíc dolarů z cizích peněz a o své místo u stolu. Ten někdo sedí v kostele. Myslí si, že mu Bůh dluží službičku.',
    'Is that advice?': 'To je rada?',
    "In this town, honey, it's weather. Don't be clever with him. Be useful.":
      'V tomhle městě, zlato, je to počasí. Nechytračit na něj. Buď užitečný.',
    Sal: 'Sal',
    Voss: 'Voss',
    'Mister Marsh. Early. That is either manners or nerves.': 'Pane Marshi. Brzy. To je buď slušnost, nebo nervozita.',
    'Let him stand, Sal. How a man stands tells you what he is carrying.':
      'Nech ho stát, Sale. Podle toho, jak člověk stojí, poznáš, co nese.',
    'Your brother kept my books for eleven years. Then, one Tuesday, he kept them somewhere else.':
      'Tvůj bratr mi jedenáct let vedl účty. Pak je jednoho úterý začal vést jinde.',
    'I came to find him. Not to defend him.': 'Přijel jsem ho najít. Ne ho hájit.',
    'The first honest sentence anyone has said to me this month. Also useless.':
      'První upřímná věta, kterou mi tenhle měsíc někdo řekl. Taky k ničemu.',
    'He owes me nine thousand dollars and a ledger. I would like one of them back before I die.':
      'Dluží mi devět tisíc dolarů a účetní knihu. Rád bych jedno z toho dostal zpátky, než umřu.',
    'He says that every winter.': 'To říká každou zimu.',
    'This winter I mean it.': 'Tuhle zimu to myslím vážně.',
    '"I will work it off. Quietly."': '„Odpracuju to. Potichu.“',
    '"Vic\'s debt is Vic\'s. I am only listening."': '„Vicův dluh je Vicův. Já jen poslouchám.“',
    '"Where is my brother? Start there."': '„Kde je můj bratr? Začněme tím.“',
    'How do you answer the Harbourmaster?': 'Jak odpovíš správci přístavu?',
    'Quietly. Good. Quiet things last on this island.': 'Potichu. Dobře. Tiché věci na tomhle ostrově vydrží.',
    'They all mean it for a week.': 'Všichni to myslí vážně tak týden.',
    'A Marsh with a spine. Vic hid his well.': 'Marsh s páteří. Vic tu svou dobře schoval.',
    'Hard men are expensive, Anselm.': 'Tvrdí muži jsou drazí, Anselme.',
    'Everybody is looking for somebody. The trick is to be paid while you do it.':
      'Každý někoho hledá. Fígl je nechat se za to platit.',
    'He will ask questions. Questions cost extra.': 'Bude se ptát. Otázky se platí extra.',
    'Envelopes. Doors. A car now and then. You start as my errand man. You end as whatever you can carry.':
      'Obálky. Dveře. Čas od času auto. Začínáš jako můj poslíček. Skončíš jako to, co uneseš.',
    'An engine, far down the street. Climbing fast.': 'Motor, daleko v ulici. Rychle se blíží.',
    'Anselm.': 'Anselme.',
    'Pike Harrow. Dess does like her letters delivered fast.': 'Pike Harrow. Dess ráda doručuje dopisy rychle.',
    'Nobody is hurt.': 'Nikdo není zraněný.',
    'Somebody will be.': 'Někdo bude.',
    'Errand man. Finn waits at the corner with a car. Go and bring that one back to me.':
      'Poslíčku. Finn čeká na rohu s autem. Jdi a přiveď mi toho druhého.',
    'Last Ferry': 'Poslední trajekt',
    "Find Rosie's Diner": 'Najdi Rosiin bufet',
    'Go to the church and meet the Harbourmaster': 'Jdi do kostela a sejdi se se správcem přístavu',
    Kip: 'Kip',
    "Don't. Please. I only drive.": 'Nedělej to. Prosím. Já jen řídím.',
    'Who shot up the church?': 'Kdo rozstřílel kostel?',
    "Pike. Pike shoots at weather. But Dess never ordered it. Dess doesn't waste glass.":
      'Pike. Pike střílí do počasí. Ale Dess to nikdy nenařídila. Dess neplýtvá sklem.',
    'Sunday night Pike got a phone call. A church, a time, a new man in a suit.':
      'V neděli večer Pikeovi někdo zavolal. Kostel, čas, nový muž v obleku.',
    'Who knew I would be standing there?': 'Kdo věděl, že tam budu stát?',
    'You tell me. Who knew?': 'Řekni mi to ty. Kdo to věděl?',
    'Voss. Sal. Rosa. Finn.': 'Voss. Sal. Rosa. Finn.',
    "I'm twenty-two. I want to sell insurance in Boston. I will never so much as look at this island again.":
      'Je mi dvaadvacet. Chci prodávat pojištění v Bostonu. Na tenhle ostrov se už nikdy ani nepodívám.',
    'Insurance is a worse crime than the shooting.': 'Pojištění je horší zločin než střelba.',
    'Please.': 'Prosím.',
    'Kip is on his knees. Shoot him, or put the weapon away and let him go.':
      'Kip je na kolenou. Zastřel ho, nebo schovej zbraň a pusť ho.',
    Finn: 'Finn',
    'Voss says the driver has a big mouth. Make it a quiet one.':
      'Voss říká, že řidič má velkou pusu. Udělej z ní tichou.',
    'Done? Good. Come home. Do not look at the water.': 'Hotovo? Dobře. Pojď domů. Nedívej se na vodu.',
    'Well? Is it quiet?': 'No? Je ticho?',
    'Very.': 'Velmi.',
    'House Rules': 'Domácí řád',
    'Keys. Do not scratch it. It belongs to a priest.': 'Klíče. Nepoškrábej ho. Patří knězi.',
    'Sal?': 'Sal?',
    'Sal is not a priest. Sal is a man who owns a church. The grey one.':
      'Sal není kněz. Sal je chlap, kterému patří kostel. Ten šedý.',
    'Their car went toward the water. Stay close, use the pistol from the window. Stop them, do not kill the car.':
      'Jejich auto jelo k vodě. Drž se blízko, střílej pistolí z okénka. Zastav je, auto nezabíjej.',
    'What is the difference?': 'V čem je rozdíl?',
    'The car is worth money.': 'To auto má cenu.',
    'Take the grey sedan': 'Vezmi šedý sedan',
    'Run down the Harrow car. Aim from the window and shoot it out':
      'Dojeď auto Harrowových. Mířit z okénka a vystřílet ho',
    'The Harrow car is gone.': 'Auto Harrowových je pryč.',
    'They got away.': 'Utekli.',
    Pruitt: 'Pruitt',
    'Please. I only count. I count for the Skipper and I count for Pike. Everybody pays for numbers.':
      'Prosím. Já jen počítám. Počítám pro Skippera a počítám pro Pikea. Za čísla platí každý.',
    'Pike pays you for the Company numbers.': 'Pike ti platí za čísla Firmy.',
    'He pays me to tell him what the old man is selling. He told me the church thing was nothing to do with him.':
      'Platí mi, abych mu řekl, co starý prodává. Řekl mi, že s tím kostelem nemá nic společného.',
    'Selling what?': 'Co prodává?',
    'I never saw the buyer. Only the word. Calder.': 'Kupce jsem nikdy neviděl. Jen slovo. Calder.',
    Pike: 'Pike',
    'You said Thursday.': 'Říkal jsi čtvrtek.',
    'I said whenever I liked. Envelope.': 'Řekl jsem, kdy se mi zachce. Obálka.',
    'Four hundred. The old man has a new man, a Marsh. He is reading things.':
      'Čtyři sta. Starý má nového člověka, Marshe. Čte věci.',
    'The church was not ours. Tell him that, tell his priest that.':
      'Ten kostel nebyl náš. Řekni mu to, řekni to jeho knězi.',
    'Then whose?': 'Tak čí?',
    'Whoever wants a war more than I do.': 'Toho, kdo chce válku víc než já.',
    'That is the first useful thing anybody has said on this island.':
      'To je první užitečná věc, kterou tu někdo řekl.',
    'Tell Voss everything.': 'Řekni Vossovi všechno.',
    'Tell Voss only that Pruitt skims. Keep the rest.': 'Řekni Vossovi jen, že Pruitt krade. Zbytek si nech.',
    'Tell Rosa. Not Voss.': 'Řekni to Rose. Ne Vossovi.',
    'Pruitt sold the Company to the Harrows. What do you report?': 'Pruitt prodal Firmu Harrowovým. Co nahlásíš?',
    'Loose Lips': 'Prořízlá pusa',
    'New accountant, Wendell Pruitt. Counts like a man who is paid twice.':
      'Nový účetní, Wendell Pruitt. Počítá jako člověk, který bere plat dvakrát.',
    'Voss wants to know by whom. Follow him. Do not touch him. Do not let him see you have a gun.':
      'Voss chce vědět kým. Sleduj ho. Nedotýkej se ho. Nenech ho vidět, že máš zbraň.',
    'And if he sees me anyway?': 'A když mě stejně uvidí?',
    'Then you are a man who likes banks.': 'Pak jsi člověk, který má rád banky.',
    'Another thing. Sal says the Harrow driver was seen buying fish on Tuesday. Alive. Curious, that.':
      'Ještě něco. Sal říká, že řidiče Harrowových viděli v úterý kupovat ryby. Živého. Zvláštní.',
    'Fish is a long way from the grave.': 'Ryby mají k hrobu daleko.',
    'Wait for Pruitt outside the Island Savings Bank': 'Počkej na Pruitta před bankou Island Savings',
    'He is running. Catch him': 'Utíká. Chyť ho',
    'Follow Pruitt. Stay out of sight': 'Sleduj Pruitta. Zůstaň nepozorován',
    Noticed: 'Zpozorován',
    'Pruitt is gone.': 'Pruitt je pryč.',
    'Who is that? Stay away from me!': 'Kdo to je? Nechoď ke mně!',
    'You lost him.': 'Ztratil jsi ho.',
    Bray: 'Bray',
    "Sit. I'm buying. This is the part where you put something in my drink, or I ask about your brother. I always forget the order.":
      'Sedni si. Platím já. Tohle je ta chvíle, kdy mi dáš něco do pití, nebo se zeptám na tvého bratra. Pořád zapomínám pořadí.',
    'You know who I am.': 'Víš, kdo jsem.',
    "You have Vic Marsh's chin and a suit nobody here can afford. I own the cannery, Mister Marsh. Gossip is a by-product.":
      'Máš bradu Vica Marshe a oblek, na který tu nikdo nemá. Vlastním konzervárnu, pane Marshi. Drby jsou vedlejší produkt.',
    'Voss is not collecting from me. He is clearing me. Calder Group has bought the harbour. My land is the last lot that is not signed.':
      'Voss ode mě nevybírá. Vyklízí mě. Calder Group koupila přístav. Moje pozemky jsou poslední, které nejsou podepsané.',
    'Who is Calder?': 'Kdo je Calder?',
    'Mainland money. The bridges are shut so nobody can leave before the paper is signed. Repairs. Ha.':
      'Peníze z pevniny. Mosty jsou zavřené, aby nikdo neodjel, než se podepíše papír. Opravy. Ha.',
    "I have a ticket for the six o'clock ferry. My wife is already across. Let me walk to that pier. I will never say your name.":
      'Mám lístek na šestihodinový trajekt. Žena už je na druhé straně. Nech mě dojít k tomu molu. Nikdy neřeknu tvoje jméno.',
    '"Finish your drink. Then walk to the ferry. I was never here."':
      '„Dopij. Pak jdi na trajekt. Nikdy jsem tu nebyl.“',
    '"Voss sends his regards."': '„Voss posílá pozdrav.“',
    'Bray is begging. The Harbourmaster wants him dead.': 'Bray prosí. Správce přístavu ho chce mrtvého.',
    'God keep you. And your brother, if he is where I think.':
      'Bůh tě opatruj. A tvého bratra, jestli je tam, kde myslím.',
    'Where do you think?': 'Kde si myslíš, že je?',
    'Where a bookkeeper hides. Somewhere with numbers and no neighbours.':
      'Kde se schovává účetní. Někde, kde jsou čísla a žádní sousedé.',
    'Then I will have the whisky.': 'Tak si dám tu whisky.',
    'The pill goes into the glass while he looks at the door. He drinks it anyway.':
      'Pilulka skončí ve sklenici, zatímco se dívá ke dveřím. Stejně to vypije.',
    'You will want to leave before it takes. I drive badly when I am tired.':
      'Budeš chtít odejít, než to zabere. Když jsem unavený, řídím špatně.',
    'Take this. The draft of the sale. Calder, Voss, my lot. Vic photocopied it for me in March, the careful man.':
      'Vezmi si to. Návrh prodeje. Calder, Voss, můj pozemek. Vic mi ho v březnu okopíroval, ten opatrný chlap.',
    'Why give it to me?': 'Proč mi to dáváš?',
    'Because a man with the paper is harder to bury than a man with an opinion.':
      'Protože člověka s papírem je těžší pohřbít než člověka s názorem.',
    'The ferry is leaving. Do not be so quick to be good. It looks suspicious.':
      'Trajekt odjíždí. Nebuď tak rychlý v dobrých skutcích. Vypadá to podezřele.',
    'A Quiet Man': 'Tichý muž',
    'Cornelius Bray owns the cannery. He has refused to sell for six months. Six months is a long time to be wrong.':
      'Cornelius Bray vlastní konzervárnu. Šest měsíců odmítá prodat. Šest měsíců je dlouhá doba mýlit se.',
    'What is wrong about it?': 'Co je na tom špatně?',
    'Nothing. It is merely inconvenient. He drinks at the Rusty Anchor at five.':
      'Nic. Je to jen nepohodlné. V pět pije v Rezavé kotvě.',
    'A man like that has accidents. See that he has a tidy one.':
      'Takový člověk má nehody. Postarej se, aby měl úhlednou.',
    'And if he does not want one?': 'A když žádnou nechce?',
    'Nobody does, Mister Marsh. That is why they are accidents.':
      'Nikdo nechce, pane Marshi. Proto se jim říká nehody.',
    'Find Bray at the Rusty Anchor': 'Najdi Braye v Rezavé kotvě',
    "Follow Bray's car to the pier road. Stay unseen": 'Sleduj Brayovo auto po silnici k molu. Zůstaň nepozorován',
    'A tragedy. Poor Cornelius. Come and see Voss, he will want to look at you.':
      'Tragédie. Chudák Cornelius. Zajdi za Vossem, bude se na tebe chtít podívat.',
    'Get Bray to the pier. Keep him alive': 'Dostaň Braye k molu. Udrž ho naživu',
    'Walk fast. Walk like a man who is not escorting anyone.': 'Jdi rychle. Jdi jako člověk, který nikoho nedoprovází.',
    'Bray was killed.': 'Bray byl zabit.',
    Mick: 'Mick',
    'Sorry, suit. Skipper cleans up after himself.': 'Promiň, obleku. Skipper po sobě uklízí sám.',
    'Did it go well?': 'Šlo to dobře?',
    'Tidy.': 'Úhledně.',
    Wanted: 'Hledaný',
    Teller: 'Pokladní',
    'Quiet voices, nice hands. I do the shouting, you do the reading.': 'Tiché hlasy, pěkné ruce. Já řvu, ty čteš.',
    'Box 214. A signature and a key.': 'Schránka 214. Podpis a klíč.',
    'Skipper wants what is inside before the vault closes for the day.':
      'Skipper chce, co je uvnitř, než se trezor na dnešek zavře.',
    'Sir, I need the bank manager.': 'Pane, potřebuju vedoucího banky.',
    'Nobody needs a manager. Hands where I can see them.': 'Nikdo vedoucího nepotřebuje. Ruce tam, kde je vidím.',
    "Box 214 holds one envelope. My name is on it, in Vic's tidy hand.":
      'Ve schránce 214 je jedna obálka. Moje jméno na ní je napsané Vicovým úhledným písmem.',
    '"Leo, if you read this, they used you to get this box. A Marsh signature. Burn the Blue Book or hide it, but never hand it over. Rosa knows where I sleep."':
      '„Leo, jestli to čteš, použili tě, aby se dostali k téhle schránce. Podpis Marshe. Spal Modrou knihu, nebo ji schovej, ale nikdy ji nevydávej. Rosa ví, kde spím.“',
    'What does it say?': 'Co tam stojí?',
    'Rates are going up.': 'Sazby rostou.',
    'A bell, high on the wall. Then a siren, close.': 'Zvonek vysoko na zdi. Pak siréna, blízko.',
    'That was not meant to happen. Somebody pressed it before we came in.':
      'Tohle se nemělo stát. Někdo ho stiskl, než jsme vešli.',
    'Ah. Ah, that is a stomach. That is mine.': 'Ách. Ách, to je břicho. To je moje.',
    'Mick.': 'Micku.',
    'Get me out of here, suit. I am not nice company on a floor.':
      'Dostaň mě odsud, obleku. Na podlaze nejsem příjemná společnost.',
    'Take Mick. Carry him out.': 'Vezmi Micka. Odnes ho.',
    'Take the box and run. Mick is a big boy.': 'Vezmi schránku a utíkej. Mick je velký kluk.',
    'Sirens at the door. Mick is bleeding.': 'Sirény u dveří. Mick krvácí.',
    "Heavy bastard, aren't I. Remember this when I owe you.": 'Těžký bastard, co? Pamatuj si to, až ti budu dlužit.',
    'Right. Right. Go on, then. I will remember who stands where.':
      'Dobře. Dobře. Tak jdi. Budu si pamatovat, kdo kde stál.',
    'Sticky Fingers': 'Lepkavé prsty',
    'Bank job, suit. Island Savings, box 214. It has your family name on the card.':
      'Bankovní akce, obleku. Island Savings, schránka 214. Na kartě je jméno tvé rodiny.',
    'Vic rented it.': 'Vic ji pronajal.',
    'Vic rented a lot of things.': 'Vic pronajal spoustu věcí.',
    'Voss needs a Marsh signature. That is you. Do not worry, I do the loud part.':
      'Voss potřebuje podpis Marshe. To jsi ty. Neboj, tu hlasitou část dělám já.',
    'Meet Mick at the Island Savings Bank': 'Sejdi se s Mickem u banky Island Savings',
    Dispatch: 'Dispečink',
    'All units, Island Savings, shots fired.': 'Všem jednotkám, Island Savings, střelba.',
    'Take Mick to the Rusty Anchor. Keep him alive': 'Odvez Micka do Rezavé kotvy. Udrž ho naživu',
    'Report to the Rusty Anchor': 'Hlas se v Rezavé kotvě',
    'Mick bled out.': 'Mick vykrvácel.',
    'Never forget a heavy man who carried me.': 'Nikdy nezapomenu těžkého chlapa, který mě nesl.',
    'Hope the box was worth it.': 'Doufám, že ta schránka za to stála.',
    'A hard day. Voss will want to see you, one of these.': 'Těžký den. Voss tě bude chtít vidět, jednou z těchto dnů.',
    Lucky: 'Lucky',
    Quill: 'Quillová',
    'Third floor, bank roof. A man in a green coat will cross the junction at ten past. His name is Lucky.':
      'Třetí patro, střecha banky. Muž v zeleném kabátu přejde křižovatku v deset minut po. Jmenuje se Lucky.',
    'He carries the Harrow wages. Without the bag, Dess pays nobody for a week.':
      'Nese výplaty Harrowových. Bez tašky Dess týden nikomu nezaplatí.',
    'And the woman next to him?': 'A ta žena vedle něj?',
    'What woman?': 'Jaká žena?',
    'Brown coat. Notebook. She looks like she is taking attendance.':
      'Hnědý kabát. Zápisník. Vypadá, jako by dělala prezenci.',
    'A reporter. Take your time. Not that much time.': 'Novinářka. Dej si načas. Ne tolik času.',
    'Long Shadow': 'Dlouhý stín',
    'Lucky Harrow carries the Harrow wages. Cousin. He crosses by the bank at ten past, daily.':
      'Lucky Harrow nosí výplaty Harrowových. Bratranec. Každý den přechází u banky v deset po.',
    'You want him dead.': 'Chceš ho mrtvého.',
    'I want the bag. Dead is how one carries it.': 'Chci tašku. Mrtvý je způsob, jak ji nést.',
    'The roof of the bank has a good view. The door is open.': 'Ze střechy banky je dobrý výhled. Dveře jsou otevřené.',
    'Go to the bank': 'Jdi k bance',
    'Sniper roof: shoot Lucky, or hold your fire. Someone is standing next to him':
      'Odstřelovač na střeše: zastřel Luckyho, nebo nestřílej. Vedle něj někdo stojí',
    Roof: 'Střecha',
    'Lucky and a woman in a brown coat. Your call.': 'Lucky a žena v hnědém kabátě. Je to na tobě.',
    'Rifle fire near the bank. Chief Crane wants it closed down.':
      'Střelba z pušky u banky. Šéf Crane to chce uzavřít.',
    'Lose the police. Crane is coming himself': 'Uteč policii. Crane jede osobně',
    'You are quick. Nobody quick is ever innocent.': 'Jsi rychlý. Nikdo rychlý není nevinný.',
    'Mara Quill, the mainland. I am a detective. I watched you with a rifle at a woman in a brown coat.':
      'Mara Quillová, z pevniny. Jsem detektivka. Viděla jsem tě s puškou na ženu v hnědém kabátě.',
    'I saw her too.': 'Viděl jsem ji taky.',
    'And you shot a man instead.': 'A místo toho jsi zastřelil muže.',
    'And you did not shoot. That I noticed.': 'A ty jsi nestřílela. Všiml jsem si.',
    'Your brother sent me a letter in February. Take my card. When you are tired of being useful to a murderer, call.':
      'Tvůj bratr mi v únoru poslal dopis. Vezmi si moji vizitku. Až tě omrzí být užitečný vrahovi, zavolej.',
    'Why would I call a cop?': 'Proč bych volal policajtce?',
    'Because I am the only one on this island who is not on his payroll.':
      'Protože jsem jediná na tomhle ostrově, kdo není na jeho výplatní pásce.',
    "Clean. The wages are in the Skipper's hand now.": 'Čisté. Výplaty jsou teď v rukou Skippera.',
    'You let him walk? Voss will call that a lapse. I call it interesting.':
      'Nechal jsi ho jít? Voss tomu řekne přešlap. Já tomu říkám zajímavé.',
    Dess: 'Dess',
    'So this is the suit. Smaller than the stories.': 'Takže tohle je ten oblek. Menší, než říkají historky.',
    'Mister Voss proposes the same terms, in better English: no more windows, no more cars.':
      'Pan Voss navrhuje stejné podmínky, lepší angličtinou: žádná další okna, žádná další auta.',
    'Terms. Do you know what Voss wants? Not peace. He wants us tired.':
      'Podmínky. Víš, co Voss chce? Ne mír. Chce nás unavené.',
    'He wants us on our knees, sis. I would like to shoot him in the cap.':
      'Chce nás na kolenou, ségra. Rád bych ho střelil do čepice.',
    'Pike. Wait outside.': 'Pike. Počkej venku.',
    'Calder. Ever hear the word? A mainland firm that has been paying Voss since spring. The bridges, the fake war, all of it so nobody notices a signature.':
      'Calder. Slyšel jsi to slovo? Firma z pevniny, která Vossovi platí od jara. Mosty, falešná válka, všechno proto, aby si nikdo nevšiml podpisu.',
    'You have proof?': 'Máš důkaz?',
    'I have a brother who counts the dead. Sometimes it is the same.':
      'Mám bratra, který počítá mrtvé. Někdy je to totéž.',
    'Two cars pull in behind the warehouse. Doors, fast.': 'Dvě auta zajedou za sklad. Dveře, rychle.',
    'That is not mine.': 'To není moje.',
    'Not mine either!': 'Moje taky ne!',
    'Pull Dess down behind the crates.': 'Stáhni Dess za bedny.',
    'Run for the door. Every man for himself.': 'Běž ke dveřím. Každý sám za sebe.',
    'Gunfire from the roller door. Dess is in the open.':
      'Střelba z rolovacích vrat. Dess je na otevřeném prostranství.',
    'You are an idiot. Thank you.': 'Jsi idiot. Děkuju.',
    'Run, then, suit! Run!': 'Tak utíkej, obleku! Utíkej!',
    Truce: 'Příměří',
    'Peace talk with the Harrows at the warehouse at the docks. Voss sent you because a Marsh is nobody to anyone.':
      'Mírové jednání s Harrowovými ve skladu v docích. Voss tě poslal, protože Marsh není pro nikoho nikdo.',
    'Thank you.': 'Děkuju.',
    'It was a compliment, in this town. It means nobody will shoot you first.':
      'V tomhle městě to byl kompliment. Znamená to, že tě nikdo nezastřelí jako prvního.',
    'One more thing. The boy you let go, Kip. He called Rosa to say Pike is not coming alone.':
      'Ještě jedna věc. Ten kluk, kterého jsi pustil, Kip. Zavolal Rose, že Pike nepřijde sám.',
    'Then I go prepared.': 'Tak půjdu připravený.',
    'Go to the warehouse for the meeting': 'Jdi na schůzku do skladu',
    'Survive the ambush': 'Přežij léčku',
    'We owe you a life. Today. Do not ask what tomorrow costs.':
      'Dlužíme ti život. Dnes. Neptej se, kolik bude stát zítřek.',
    'Whoever sent them knew where you were. Mind your friends.': 'Kdo je poslal, věděl, kde jsi. Pozor na přátele.',
    'Voss will be glad you are alive. That is the worrying part.': 'Voss bude rád, že žiješ. To je to znepokojivé.',
    'The Harrows did not know where the church would be. Neither did I, until Sal told me to tell her.':
      'Harrowovi nevěděli, kde bude ten kostel. Já taky ne, dokud mi Sal neřekl, abych jí to řekl.',
    'Her.': 'Jí.',
    'Quill. Detective Quill. She has my sister. No, Crane has my sister. Quill is the one who gave me the number to ring.':
      'Quillová. Detektivka Quillová. Má moji sestru. Ne, Crane má moji sestru. Quillová je ta, která mi dala číslo, kam volat.',
    'I told them about your church. I told them about the warehouse. I am the leak, Leo. I am a very small leak.':
      'Řekl jsem jim o tvém kostele. Řekl jsem jim o skladu. Já jsem ten únik, Leo. Jsem hodně malý únik.',
    'You also drove me every day for three weeks.': 'Taky jsi mě tři týdny každý den vozil.',
    'Aye. Three weeks of the best conversations I ever had.': 'Jo. Tři týdny nejlepších rozhovorů, co jsem kdy měl.',
    'On the roof of the cannery, something glints.': 'Na střeše konzervárny se něco zalesklo.',
    "That is Sal's man. He has been up there since I called you. You are meant to do it, or he will. I think he will do both of us.":
      'To je Salův člověk. Je tam od chvíle, co jsem ti zavolal. Máš to udělat ty, jinak to udělá on. Myslím, že zvládne nás oba.',
    "Shoot Finn. Voss's orders.": 'Zastřel Finna. Vossův rozkaz.',
    'Let him go. Tell him to run.': 'Pusť ho. Řekni mu, ať uteče.',
    'Keep him. A leak can be pointed in the right direction.': 'Nech si ho. Únik se dá nasměrovat správným směrem.',
    'Finn has told the police. A sniper is watching the pier.': 'Finn to řekl policii. Mole hlídá odstřelovač.',
    'Not in the face, then. I would like my sister to recognise me.':
      'Tak ne do obličeje. Chtěl bych, aby mě sestra poznala.',
    'If you ever see a boy on the mainland ferry waving, wave back.':
      'Jestli někdy uvidíš kluka na trajektu na pevninu mávat, zamávej zpátky.',
    'Aye. Aye, I can lie to Quill. Just tell me what the lie is.':
      'Jo. Jo, Quillové umím lhát. Jen mi řekni, co mám říct.',
    'Finn drops without a word. The roof is already empty.': 'Finn padá beze slova. Střecha je už prázdná.',
    'Too slow. I was too slow.': 'Moc pomalu. Byl jsem moc pomalý.',
    'Dead Weight': 'Mrtvá váha',
    'Finn asked to see you at the pier. Alone. He cried on my phone.':
      'Finn chtěl, aby ses s ním sešel na molu. Sám. Do telefonu plakal.',
    'Finn does not cry.': 'Finn neplače.',
    'He does now.': 'Teď ano.',
    'Be kind to him. Or be quick. Not both.': 'Buď na něj hodný. Nebo rychlý. Ne obojí.',
    'Meet Finn at the pier': 'Sejdi se s Finnem na molu',
    'Sad business. A man in the water, a man in the book.': 'Smutná věc. Muž ve vodě, muž v knize.',
    'Voss asked after you. Go to him in the morning.': 'Voss se na tebe ptal. Zajdi za ním ráno.',
    Vic: 'Vic',
    'Leo. You look like an insurance policy.': 'Leo. Vypadáš jako pojistka.',
    'You look like a man who owes me a birthday card.': 'Vypadáš jako člověk, který mi dluží blahopřání k narozeninám.',
    'I did not steal from Voss. I read the books. Calder pays him for the harbour. Voss pays Crane for the bridges. And Voss puts Marsh on the contract as the patsy because he knows I would have talked.':
      'Vossovi jsem nekradl. Četl jsem účty. Calder mu platí za přístav. Voss platí Craneovi za mosty. A Voss dává do smlouvy Marshe jako obětního beránka, protože ví, že bych mluvil.',
    'Marsh. Me.': 'Marsh. Já.',
    'Your name goes on the transfer the day he dies. You are the man who sold the island.':
      'Tvoje jméno půjde na převod v den jeho smrti. Ty jsi ten, kdo prodal ostrov.',
    'And I hid him because he is the only man who ever made my accounts balance.':
      'A schoval jsem ho, protože je jediný, kdo kdy dokázal, aby mi účty seděly.',
    'The Blue Book is under the third plank. Everything. Calder, Voss, Crane, Sal. Sal is his man at the mainland end.':
      'Modrá kniha je pod třetím prknem. Všechno. Calder, Voss, Crane, Sal. Sal je jeho člověk na straně pevniny.',
    'Headlights across the barn door. Engines.': 'Světla před vraty stodoly. Motory.',
    'Sal.': 'Sal.',
    'Leo. Whatever I did, I did it to get you here.': 'Leo. Cokoli jsem udělal, udělal jsem to, abych tě sem dostal.',
    'Blue Book': 'Modrá kniha',
    'You have his chin and my patience. Come to the barn on the west road.':
      'Máš jeho bradu a moji trpělivost. Přijď do stodoly na západní silnici.',
    'Ask nobody. Bring a gun.': 'Neptej se nikoho. Vezmi zbraň.',
    'Go to the barn on the west road': 'Jdi do stodoly na západní silnici',
    'Defend the barn. Wave 1': 'Braň stodolu. Vlna 1',
    'Mister Marsh! Down here! I have a rifle, I have never used a rifle!':
      'Pane Marshi! Tady dole! Mám pušku, nikdy jsem z žádné nestřílel!',
    'More! They are coming round the back!': 'Další! Jdou zezadu!',
    'Defend the barn. Wave 2': 'Braň stodolu. Vlna 2',
    'The book is yours. Whatever you do with it, do not give it to Voss.':
      'Kniha je tvoje. Ať s ní uděláš cokoli, nedávej ji Vossovi.',
    'Voss is dying. What does he want?': 'Voss umírá. Co chce?',
    'The chair, for you. A very polite noose.': 'Pro tebe křeslo. Velmi zdvořilá oprátka.',
    Hale: 'Hale',
    'Marsh. We are about to be partners.': 'Marshi. Budeme partneři.',
    'Where is the contract?': 'Kde je smlouva?',
    'In the car. With your name on it. And an unfortunate typo: Harbourmaster.':
      'V autě. S tvým jménem. A nešťastným překlepem: správce přístavu.',
    'You are not the one I came to see.': 'Nejsi ten, za kým jsem přišel.',
    'Neither is anybody else, in this business.': 'V tomhle byznysu nikdo jiný taky ne.',
    'Marked Car': 'Označené auto',
    Dutch: 'Dutch',
    'Everyone buys from me. Nobody trusts me. That is a good business.':
      'Každý nakupuje ode mě. Nikdo mi nevěří. To je dobrý byznys.',
    'The Calder man drives a black sedan. It sits outside the pier hotel while Hale sleeps. The contract is in the glove box.':
      'Calderův člověk jezdí černým sedanem. Stojí před hotelem u mola, zatímco Hale spí. Smlouva je v přihrádce.',
    'You want the car.': 'Chceš to auto.',
    'I want you alive and in my warehouse. The police will want the same, in a different order.':
      'Chci tě živého v mém skladu. Policie bude chtít totéž, v jiném pořadí.',
    'Find the black Calder sedan by the pier': 'Najdi černý Calderův sedan u mola',
    'That is my car! Crane! Crane!': 'To je moje auto! Crane! Crane!',
    "Drive the marked car to Dutch's warehouse": 'Odvez označené auto do Dutchova skladu',
    'You lost the car.': 'Ztratil jsi auto.',
    'Read it.': 'Přečti si to.',
    '"The undersigned, Leo Marsh, Harbourmaster of Gull Island, sells."':
      '„Níže podepsaný, Leo Marsh, správce přístavu ostrova Gull, prodává.“',
    'The date is Sunday. Voss will die on Sunday, or he will not.': 'Datum je neděle. Voss zemře v neděli, nebo ne.',
    'Either way my name is on it.': 'Tak či tak je tam moje jméno.',
    'Yes. A man is just a signature with a bad day.': 'Jo. Člověk je jen podpis, který má špatný den.',
    'Sit. No. Stand. I forget which one means I trust you.':
      'Sedni si. Ne. Stůj. Zapomínám, které z toho znamená, že ti věřím.',
    'The book, Leo. And Vic. And the notebooks of that woman Quill. All of it, tonight.':
      'Ta kniha, Leo. A Vic. A zápisníky té ženské Quillové. Všechno, dnes večer.',
    'The contract has my name on it.': 'Ve smlouvě je moje jméno.',
    'It does. I had hoped to ask you before you read it. I am old. Somebody has to be the Harbourmaster, and he cannot be a fool.':
      'Je. Doufal jsem, že se tě zeptám dřív, než si ji přečteš. Jsem starý. Někdo musí být správcem přístavu a nemůže to být blázen.',
    'He cannot be a Marsh, Anselm.': 'Nemůže to být Marsh, Anselme.',
    'He can be exactly a Marsh. Look at his chin.': 'Může to být přesně Marsh. Podívej se na jeho bradu.',
    'Take the chair. Become the Harbourmaster.': 'Zaujmi křeslo. Staň se správcem přístavu.',
    'Refuse. The book goes to the police.': 'Odmítni. Kniha jde na policii.',
    'Say nothing.': 'Nic neříkej.',
    'Voss offers you his place.': 'Voss ti nabízí své místo.',
    'No. The island is not for sale, and neither am I.': 'Ne. Ostrov není na prodej, já taky ne.',
    'Pity. I liked you.': 'Škoda. Měl jsem tě rád.',
    'Pity indeed.': 'Opravdu škoda.',
    'Silence is also an answer, Leo. It is the one cowards prefer.':
      'Mlčení je taky odpověď, Leo. Ta, kterou mají rádi zbabělci.',
    'The tide is slack. Nothing moves in or out for a quarter of an hour. I used to like it. Everything is possible.':
      'Příliv ustal. Čtvrt hodiny se nic nehýbe dovnitř ani ven. Dřív jsem to měl rád. Všechno je možné.',
    'Kill me, then. Or give me to Quill. Or take the chair. I am so tired.':
      'Tak mě zabij. Nebo mě dej Quillové. Nebo zaujmi křeslo. Jsem tak unavený.',
    'Shoot him. Burn the Blue Book.': 'Zastřel ho. Spal Modrou knihu.',
    'Hand him and the book to Quill.': 'Předej ho i s knihou Quillové.',
    'Walk away. Let the tide decide.': 'Odejdi. Nech rozhodnout příliv.',
    'Voss is at your mercy. Decide.': 'Voss je ti vydán napospas. Rozhodni se.',
    'You are the Harbourmaster.': 'Jsi správce přístavu.',
    'The chair is warm. The island belongs to you and so does the signature.':
      'Křeslo je teplé. Ostrov patří tobě a podpis taky.',
    'Vic left on the morning ferry. He does not write.': 'Vic odjel ranním trajektem. Nepíše.',
    'Rosa still opens at six. She sometimes asks about the weather.':
      'Rosa pořád otevírá v šest. Občas se zeptá na počasí.',
    'You burned the book.': 'Spálil jsi knihu.',
    'The Calder deal collapses without its papers. The bridges open on a Tuesday.':
      'Calderův obchod se bez papírů zhroutí. Mosty se otevřou v úterý.',
    'Vic and Leo take the first ferry, side by side, saying nothing.':
      'Vic a Leo nasednou na první trajekt, bok po boku, beze slova.',
    'Rosa keeps the diner. She says she knew all along.': 'Rosa si nechá bufet. Říká, že to věděla celou dobu.',
    'You gave the island away to the law.': 'Dal jsi ostrov zákonu.',
    'Quill takes the book and Voss. Crane resigns on the same page.':
      'Quillová bere knihu i Vosse. Crane rezignuje na téže stránce.',
    'You testify for eleven days. The suit never quite fits again.':
      'Svědčíš jedenáct dní. Oblek už ti nikdy úplně nesedne.',
    'Vic runs a small accounting office on the mainland. He is not allowed to hide anything.':
      'Vic vede na pevnině malou účetní kancelář. Nesmí nic skrývat.',
    'Your name was on the contract.': 'Tvoje jméno bylo ve smlouvě.',
    'Crane finds your signature on the sale. Nobody asks about your side.':
      'Crane najde tvůj podpis na prodeji. Nikdo se neptá na tvoji stranu.',
    'You are held on the mainland. The island celebrates its new owners.':
      'Držíš se na pevnině. Ostrov slaví své nové majitele.',
    'Vic sends you a postcard: "Sorry. I counted wrong."': 'Vic ti pošle pohlednici: „Promiň. Špatně jsem to sečetl.“',
    'Many people owe you something, and some of them even remember.':
      'Mnoho lidí ti něco dluží a někteří si na to i pamatují.',
    'Few people on the island speak of you. That is how it is done.':
      'Na ostrově o tobě mluví málokdo. Tak se to dělá.',
    'Finn writes from the mainland. His sister is out.': 'Finn píše z pevniny. Jeho sestra je venku.',
    'Kip sells insurance in Boston. He is bad at it.': 'Kip prodává pojištění v Bostonu. Jde mu to špatně.',
    'Cornelius Bray reopened the cannery with a new lock.': 'Cornelius Bray znovu otevřel konzervárnu s novým zámkem.',
    'Mick still limps and still tells the story of his stomach.':
      'Mick pořád kulhá a pořád vypráví příběh o svém břichu.',
    'The story is over. Side jobs go on.': 'Příběh skončil. Vedlejší práce pokračují.',
    'Rosa can tell the story again.': 'Rosa ti příběh může vyprávět znovu.',
    'Slack Tide': 'Odliv',
    'The Skipper wants you in the church tonight. Bring the book. Bring your brother.':
      'Skipper tě chce dnes večer v kostele. Přines knihu. Přiveď bratra.',
    'And if I bring neither?': 'A když nepřinesu ani jedno?',
    'Then the evening will be shorter.': 'Tak bude večer kratší.',
    'Go to the church. Voss is waiting': 'Jdi do kostela. Voss čeká',
    'Crane has found you. Lose him': 'Crane tě našel. Setřes ho',
    "Sal's men are in the church. Fight your way to the pier": 'Salovi lidé jsou v kostele. Probij se k molu',
    'Get to the pier. Voss is waiting': 'Dojdi k molu. Voss čeká',
    'Switch between English and Čeština.': 'Přepni mezi angličtinou a češtinou.',
    'The game text is translated as you play. Some names and map signs stay in English.':
      'Text hry se překládá za chodu. Některá jména a nápisy ve světě zůstanou anglicky.',
  };

  // ---------- rules for text with numbers in it ----------
  const plural = (n, a, b, c) => (n == 1 ? a : n >= 2 && n <= 4 ? b : c);
  const RULES = [
    [/^(\d+) of (\d+)$/, m => m[1] + ' z ' + m[2]],
    [/^(.*?) {2}\$([\d,]+)$/, m => tr(m[1]) + '  $' + m[2]],
    [/^(.*?) {2}Unlocked (.*)$/, m => tr(m[1]) + '  Odemčeno ' + m[2]],
    [/^(.*?) {2}\+\$(\d+) \+(\d+) XP$/, m => tr(m[1]) + '  +$' + m[2] + ' +' + m[3] + ' XP'],
    [/^(\d+) of (\d+) unlocked$/, m => m[1] + ' z ' + m[2] + ' odemčeno'],
    [
      /^New challenges in (.*)\. Progress counts while you play\.$/,
      m => 'Nové výzvy za ' + m[1] + '. Postup se počítá, když hraješ.',
    ],
    [
      /^(Done\. |.*?\. )?Reward \$(\d+) \+ (\d+) XP$/,
      m => (m[1] ? tr(m[1].trim()) + ' ' : '') + 'Odměna $' + m[2] + ' + ' + m[3] + ' XP',
    ],
    [/^Best: (.*)$/, m => 'Nejlepší: ' + tr(m[1])],
    [
      /^(.*?) · (\d+) laps? · (.*)$/,
      m => tr(m[1]) + ' · ' + m[2] + ' ' + plural(m[2], 'kolo', 'kola', 'kol') + ' · ' + tr(m[3]),
    ],
    [
      /^LAP (\d+)\/(\d+)\s+·\s+(\d+)(?:st|nd|rd|th) of (\d+)\s+·\s+(.*)$/,
      m => 'KOLO ' + m[1] + '/' + m[2] + '  ·  ' + m[3] + '. z ' + m[4] + '  ·  ' + m[5],
    ],
    [
      /^Joins the closest lobby with a free place\. Up to (\d+) players on one island\.$/,
      m => 'Připojí tě do nejbližší hry s volným místem. Až ' + m[1] + ' hráčů na jednom ostrově.',
    ],
    [/^LV (\d+)$/, m => 'ÚR. ' + m[1]],
    [/^Round (\d+)$/, m => 'Kolo ' + m[1]],
    [/^Chapter (\d+)$/, m => 'Kapitola ' + m[1]],
    [/^Chapter (\d+): (.*) complete$/, m => 'Kapitola ' + m[1] + ': ' + tr(m[2]) + ' dokončena'],
    [/^(\d+) m to go$/, m => 'Zbývá ' + m[1] + ' m'],
    [/^Order delivered\. (\d+) to go\.$/, m => 'Objednávka doručena. Zbývá: ' + m[1] + '.'],
    [/^Joining (\d+) players?, (\d+) ms$/, m => 'Připojuji se, hráčů: ' + m[1] + ', ' + m[2] + ' ms'],
    [/^(\d+) stars?$/, m => m[1] + ' ' + plural(m[1], 'hvězda', 'hvězdy', 'hvězd')],
    [
      /^Best at (\d+) stars?: (.*)$/,
      m => 'Nejlepší při ' + m[1] + ' ' + plural(m[1], 'hvězdě', 'hvězdách', 'hvězdách') + ': ' + m[2],
    ],
    [/^Next: "(.*)" - ask (.*)$/, m => 'Další: „' + tr(m[1]) + '“ – zeptej se: ' + m[2]],
    [/^Continue "(.*)": talk to (.*)$/, m => 'Pokračovat: „' + tr(m[1]) + '“ – promluv si s ' + m[2]],
    [/^Take down (\d+) people$/, m => 'Sundej ' + m[1] + ' lidí'],
    [/^Do (\d+) jobs$/, m => 'Udělej ' + m[1] + ' prací'],
    [/^(\d+) wins?$/, m => m[1] + ' ' + plural(m[1], 'výhra', 'výhry', 'výher')],
  ];
  // a text that starts with one of these keys: the Czech start, then the rest (translated too)
  let PRE = null;
  const preList = () =>
    PRE ||
    (PRE = Object.keys(CS)
      .filter(k => /[ :($x+-]$/.test(k) && k.length > 2)
      .sort((a, b) => b.length - a.length));
  const miss = new Set();
  function tr(s) {
    if (lang !== 'cs' || typeof s !== 'string' || s.length > 400) return s;
    if (CS.hasOwnProperty(s)) return CS[s];
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    const core = m[2];
    if (core.length < 2 || !/[A-Za-z]{2}/.test(core)) return s;
    if (miss.has(core)) return s;
    let out = null;
    if (CS.hasOwnProperty(core)) out = CS[core];
    else {
      for (const [re, f] of RULES) {
        const r = re.exec(core);
        if (r) {
          out = f(r);
          break;
        }
      }
      if (out == null)
        for (const k of preList())
          if (core.length > k.length && core.startsWith(k)) {
            out = CS[k] + tr(core.slice(k.length));
            break;
          }
    }
    if (out == null) {
      if (miss.size > 3000) miss.clear();
      miss.add(core);
      return s;
    }
    return m[1] + out + m[3];
  }
  window.TR = tr;
  // later files (79+) add their own Czech here: TR.add({ 'English': 'Česky' })
  tr.add = o => {
    Object.assign(CS, o);
    miss.clear();
  };

  // ---------- the DOM: translated in place, English kept in a WeakMap ----------
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const TXT = new WeakMap(),
    ATT = new WeakMap();
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT|CANVAS)$/;
  function tNode(n) {
    const p = n.parentNode;
    if (!p || SKIP.test(p.nodeName)) return;
    const v = n.nodeValue,
      e = TXT.get(n);
    if (e) {
      if (v === e.cs) return; // our own write
      TXT.delete(n); // the game wrote new text
    }
    const t = tr(v);
    if (t !== v) {
      TXT.set(n, { en: v, cs: t });
      n.nodeValue = t;
    }
  }
  function tAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null) return;
    let m = ATT.get(el);
    const e = m && m[a];
    if (e) {
      if (v === e.cs) return;
      delete m[a];
    }
    const t = tr(v);
    if (t !== v) {
      if (!m) ATT.set(el, (m = {}));
      m[a] = { en: v, cs: t };
      el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return tNode(root);
    if (root.nodeType !== 1) return;
    if (root.hasAttribute) for (const a of ATTR) if (root.hasAttribute(a)) tAttr(root, a);
    root.querySelectorAll('[title],[placeholder],[aria-label],[alt]').forEach(el => {
      for (const a of ATTR) if (el.hasAttribute(a)) tAttr(el, a);
    });
    const w = document.createTreeWalker(root, 4);
    for (let n = w.nextNode(); n; n = w.nextNode()) tNode(n);
  }
  // back to English: every node we changed gets its original text
  function restore(root) {
    const w = document.createTreeWalker(root, 4);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const e = TXT.get(n);
      if (e && n.nodeValue === e.cs) n.nodeValue = e.en;
      TXT.delete(n);
    }
    root.querySelectorAll('[title],[placeholder],[aria-label],[alt]').forEach(el => {
      const m = ATT.get(el);
      if (!m) return;
      for (const a in m) if (el.getAttribute(a) === m[a].cs) el.setAttribute(a, m[a].en);
      ATT.delete(el);
    });
  }
  const mo = new MutationObserver(recs => {
    if (lang !== 'cs') return;
    for (const r of recs) {
      if (r.type === 'characterData') tNode(r.target);
      else if (r.type === 'attributes') tAttr(r.target, r.attributeName);
      else r.addedNodes.forEach(walk);
    }
  });
  const watch = () =>
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTR,
    });

  // ---------- say(): the subtitles ----------
  if (typeof say === 'function') {
    const say0 = say;
    // the text goes in as it is: the observer translates it and keeps the English original, so switching back works
    window.say = function (t, d) {
      return say0.call(this, t, d);
    };
  }

  // ---------- switching ----------
  function apply() {
    document.documentElement.lang = lang;
    if (lang === 'cs') walk(document.body);
    else restore(document.body);
  }
  window.setLang = l => {
    if (l !== 'cs' && l !== 'en') return;
    lang = l;
    try {
      localStorage.setItem(KEY, l);
    } catch (_) {}
    miss.clear();
    apply();
    if (typeof swAgain === 'function' && document.querySelector('#ui-s-pause .swp')) swAgain();
  };
  window.getLang = () => lang;

  // a "Language" tab in Settings
  if (typeof SWTABS !== 'undefined' && typeof SWBODY !== 'undefined' && typeof swEl === 'function') {
    const row = (l, label) =>
      swEl(
        'button',
        {
          cls: 'swr' + (lang === l ? ' on' : ''),
          'data-k': 'lang-' + l,
          role: 'switch',
          'aria-checked': String(lang === l),
          onclick: () => setLang(l),
        },
        swEl('span', { cls: 'lb', text: label, lang: l }),
        swEl('b', { cls: 'pill', text: lang === l ? 'On' : 'Off' })
      );
    SWBODY.lang = () => [
      typeof swH === 'function' ? swH('Language') : swEl('h3', { text: 'Language' }),
      row('en', 'English'),
      row('cs', 'Čeština'),
      swEl('p', {
        cls: 'swn',
        text: 'The game text is translated as you play. Some names and map signs stay in English.',
      }),
    ];
    if (!SWTABS.some(t => t[0] === 'lang')) SWTABS.push(['lang', 'Language']);
  }

  // an entry in the main menu (same trick as Achievements in 71-achievements.js)
  if (window.UI && UI.main) {
    const m0 = UI.main;
    UI.main = function (o) {
      if (o && Array.isArray(o.items) && o.items.some(i => i.id == 'set') && !o.items.some(i => i.id == 'lang')) {
        const k = o.items.findIndex(i => i.id == 'set');
        o.items.splice(k, 0, {
          id: 'lang',
          label: 'Language',
          desc: 'Switch between English and Čeština.',
          run: () => setLang(lang === 'cs' ? 'en' : 'cs'),
        });
      }
      return m0.apply(this, arguments);
    };
  }

  // the main menu is first painted when 51-menu-and-network.js loads, before the entries above exist: paint it again
  if (window.MENU && MENU.main && window.GMODE === 'menu') MENU.main();

  watch();
  if (lang === 'cs') apply();
  else document.documentElement.lang = 'en';
})();
