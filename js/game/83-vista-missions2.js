// 83-vista-missions2: missions 2-4 of the Vista Real strand (Gameplay dept), written on the engine in 82-vista-missions.js
(() => {
  const V = window.VISTA,
    VM = window.VISTAMIS;
  if (!V || !VM) return;
  const SV = VM.state;
  const save = () => {
    try {
      localStorage.setItem('sw-vista', JSON.stringify(SV));
    } catch (_) {}
  };
  const at = s => (Array.isArray(s) ? s : V.spots[s]);

  TR.add({
    'House Always Wins': 'Kasino vyhrává vždycky',
    'Harbour Run': 'Jízda do přístavu',
    'Slack Tide': 'Mrtvá voda',
    Dag: 'Dag',
    // mission 2
    'Go inside the casino': 'Jdi dovnitř do kasina',
    'Go to the vault': 'Jdi do trezoru',
    'Get out of the casino': 'Vypadni z kasina',
    'Money is going missing from my tables. Three people hold keys to the vault. I am one of them.':
      'Z mých stolů mizí peníze. Klíče od trezoru mají tři lidi. Jedním jsem já.',
    'The auditors land within the hour. Fetch the ledger from my vault before they do.':
      'Auditoři dorazí do hodiny. Přines mi z trezoru účetní knihu dřív než oni.',
    'The door is open. Do not read it. Do not touch anything else.':
      'Dveře jsou otevřené. Nečti to. A na nic jiného nesahej.',
    'Do it quietly.': 'Udělej to potichu.',
    'Heavy, old leather. The ledger sits alone on the shelf.': 'Těžká, stará kůže. Kniha leží na polici úplně sama.',
    'A loose page is tucked inside the back cover.': 'V zadní vazbě je zastrčená volná stránka.',
    'Columns of money that never reached the bank. And next to the biggest sum: Mara Vale.':
      'Sloupce peněz, které nikdy nedorazily do banky. A u největší částky: Mara Vale.',
    'A siren starts to wail somewhere above.': 'Někde nad tebou začne houkat siréna.',
    'The auditors are early.': 'Auditoři jsou tu dřív.',
    'Did you read it?': 'Četl jsi to?',
    'No.': 'Ne.',
    'Every page.': 'Každou stránku.',
    'Reno studies you for a long moment.': 'Reno si tě dlouho prohlíží.',
    'Good. Then you are no use to anyone who asks.': 'Dobře. Pak nejsi k ničemu nikomu, kdo se bude ptát.',
    'Then we both know something. That makes us partners, or a problem.':
      'Pak víme oba to samé. To z nás dělá společníky, nebo problém.',
    'Walk with me later.': 'Pak se mnou půjdeš.',
    // mission 3
    'Get into a vehicle': 'Nastup do vozidla',
    'Drive to the yacht': 'Dojeď k jachtě',
    'I need the ledger aboard my yacht before the tide turns. Any car will do.':
      'Potřebuju tu knihu na své jachtě, než se obrátí příliv. Stačí jakékoliv auto.',
    'The harbour is at the far end of the island. Do not stop.': 'Přístav je na druhém konci ostrova. Nezastavuj.',
    'Keep it dry and keep it hidden.': 'Drž ji v suchu a schovanou.',
    'You are the courier. Reno said you would be quick.': 'Ty jsi kurýr. Reno říkal, že budeš rychlý.',
    'I am the captain. They call me Dag. I will take that.': 'Jsem kapitán. Říkají mi Dag. Tohle si vezmu.',
    'The tide is turning. Reno wanted it aboard before then.': 'Příliv se obrací. Reno ji chtěl na lodi dřív.',
    'Do not give it to him yet.': 'Zatím mu ji nedávej.',
    'Mara?': 'Maro?',
    'Keep quiet, and listen.': 'Mlč a poslouchej.',
    'The real handover is at the warehouse tonight. Not on the boat.':
      'Skutečné předání je dnes v noci ve skladu. Ne na lodi.',
    'Come to the gate. Bring the ledger.': 'Přijď k bráně. Přines knihu.',
    // mission 4
    'Go to the warehouse gate': 'Jdi k bráně skladu',
    'Go inside the warehouse': 'Jdi dovnitř do skladu',
    'You came. Good.': 'Přišel jsi. Dobře.',
    'He was not invited.': 'Tebe sem nikdo nezval.',
    'Neither were you, Mara. The ledger is mine. So is the money in it.':
      'Ty taky ne, Maro. Ta kniha je moje. A peníze v ní taky.',
    'Your money? Page nine says every cent came out of the people who worked for you.':
      'Tvoje peníze? Na deváté stránce stojí, že každý cent pochází od lidí, kteří pro tebe dřeli.',
    'It is a piece of paper. Hand it over, and you leave in one piece.':
      'Je to kus papíru. Dej mi ho a odejdeš v jednom kuse.',
    'Leo. You decide.': 'Leo. Rozhoduješ ty.',
    'Who gets the ledger?': 'Komu připadne kniha?',
    'Give the ledger to Reno.': 'Dej knihu Renovi.',
    'Give it to Mara.': 'Dej ji Mare.',
    'Burn it.': 'Spal ji.',
    'Smart. Cash keeps an island quiet, and I like it quiet.': 'Chytré. Peníze udrží ostrov v klidu a já mám rád klid.',
    'You made a choice, Leo. Do not make me regret it.': 'Rozhodl ses, Leo. Ať toho nemusím litovat.',
    'Then the island belongs to him again. Another year of toll and silence.':
      'Takže ostrov zase patří jemu. Další rok mýta a mlčení.',
    'Everyone in this town who was robbed will get a name and a figure.':
      'Každý, koho tu okradli, dostane jméno a číslo.',
    'Reno will fight it, and the island will not be quiet for a long time.':
      'Reno se bude bránit a ostrov bude dlouho neklidný.',
    'Thank you, Leo.': 'Díky, Leo.',
    'The flames are small, and the paper goes quickly.': 'Plameny jsou malé a papír hoří rychle.',
    'Nothing to prove, nothing to own. Maybe that is the cleanest ending.':
      'Nic k dokazování, nic k vlastnění. Možná je to nejčistší konec.',
    'You fool. That was worth more than this island!': 'Ty hlupáku. Ta kniha stála víc než celý ostrov!',
    'Now we both start from nothing.': 'Teď oba začínáme od nuly.',
    'Vista Real': 'Vista Real',
    'The book is in his hands. The island keeps its secret.': 'Kniha je v jeho rukou. Ostrov si své tajemství nechá.',
    'The book is in her hands. The island will hear the truth.': 'Kniha je v jejích rukou. Ostrov se dozví pravdu.',
    'The book is ash. The island starts over.': 'Z knihy je popel. Ostrov začíná znovu.',
  });

  // ---------- 2: House Always Wins ----------
  VM.add({
    id: 'vr2',
    name: 'House Always Wins',
    giver: 'casinoDoor',
    needs: 'vr1',
    gen: function* (m) {
      yield m.scene(function* (c) {
        const [x, z] = at('casinoDoor');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Reno', 'civ', [1.8, 2.8], 0);
        c.face('Reno', 'Leo');
        yield c.shot('two', 'Reno', 'Leo');
        yield c.say(
          'Reno',
          'Money is going missing from my tables. Three people hold keys to the vault. I am one of them.'
        );
        yield c.say('Reno', 'The auditors land within the hour. Fetch the ledger from my vault before they do.');
        yield c.say('Reno', 'The door is open. Do not read it. Do not touch anything else.');
      });
      yield m.goto('casinoFloor', 6, 'Go inside the casino');
      yield m.goto('casinoVault', 3.5, 'Go to the vault');
      yield m.scene(function* (c) {
        const [x, z] = at('casinoVault');
        c.set(x, z, Math.PI);
        c.me([0, 0]);
        yield c.shot('wide', 'Leo', null, { th: c.a + 0.5, d: 4 });
        yield c.sub('Leo', 'Heavy, old leather. The ledger sits alone on the shelf.', 2.8);
        yield c.sub('Leo', 'A loose page is tucked inside the back cover.', 2.6);
        yield c.sub(
          'Leo',
          'Columns of money that never reached the bank. And next to the biggest sum: Mara Vale.',
          3.6
        );
        yield c.sub('Leo', 'A siren starts to wail somewhere above.', 2.4);
      });
      m.limit(45);
      yield m.goto('casinoDoor', 5, 'Get out of the casino');
      m.limit(0);
      yield m.scene(function* (c) {
        const [x, z] = at('casinoDoor');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Reno', 'civ', [1.8, 2.8], 0);
        c.face('Reno', 'Leo');
        yield c.shot('two', 'Reno', 'Leo');
        yield c.say('Reno', 'The auditors are early.');
        yield c.say('Reno', 'Did you read it?');
        const k = yield c.choose(['No.', 'Every page.'], { q: 'Reno studies you for a long moment.', id: 'vr2' });
        SV.read = k == 1;
        save();
        if (k == 1) yield c.say('Reno', 'Then we both know something. That makes us partners, or a problem.');
        else yield c.say('Reno', 'Good. Then you are no use to anyone who asks.');
        yield c.say('Reno', 'Walk with me later.');
      });
      m.reward(1500, 220);
    },
  });

  // ---------- 3: Harbour Run ----------
  VM.add({
    id: 'vr3',
    name: 'Harbour Run',
    giver: 'casinoDoor',
    needs: 'vr2',
    gen: function* (m) {
      yield m.scene(function* (c) {
        const [x, z] = at('casinoDoor');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Reno', 'civ', [1.8, 2.8], 0);
        c.face('Reno', 'Leo');
        yield c.shot('two', 'Reno', 'Leo');
        yield c.say('Reno', 'I need the ledger aboard my yacht before the tide turns. Any car will do.');
        yield c.say('Reno', 'The harbour is at the far end of the island. Do not stop.');
        yield c.say('Reno', 'Keep it dry and keep it hidden.');
      });
      yield m.until(() => !!P.inCar, 'Get into a vehicle', 0);
      m.limit(170);
      yield m.goto('yacht', 10, 'Drive to the yacht');
      m.limit(0);
      yield m.scene(function* (c) {
        const [x, z] = at('yacht');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Dag', 'civ', [2, 2.6], 0);
        c.face('Dag', 'Leo');
        yield c.shot('two', 'Dag', 'Leo');
        yield c.say('Dag', 'You are the courier. Reno said you would be quick.');
        yield c.say('Dag', 'I am the captain. They call me Dag. I will take that.');
        yield c.say('Dag', 'The tide is turning. Reno wanted it aboard before then.');
        c.npc('Mara Vale', 'civ', [-2.2, 3], 0);
        c.face('Mara Vale', 'Leo');
        yield c.shot('two', 'Mara Vale', 'Leo');
        yield c.say('Mara Vale', 'Do not give it to him yet.');
        yield c.say('Leo', 'Mara?');
        yield c.say('Mara Vale', 'Keep quiet, and listen.');
        yield c.say('Mara Vale', 'The real handover is at the warehouse tonight. Not on the boat.');
        yield c.say('Mara Vale', 'Come to the gate. Bring the ledger.');
      });
      m.reward(1800, 260);
    },
  });

  // ---------- 4: Slack Tide ----------
  VM.add({
    id: 'vr4',
    name: 'Slack Tide',
    giver: 'yacht',
    needs: 'vr3',
    gen: function* (m) {
      yield m.goto('warehouseGate', 8, 'Go to the warehouse gate');
      yield m.goto('warehouseInside', 8, 'Go inside the warehouse');
      let choice = 0;
      yield m.scene(function* (c) {
        const [x, z] = at('warehouseInside');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Mara Vale', 'civ', [-2.6, 2.8], 0);
        c.npc('Reno', 'civ', [2.6, 2.8], 0);
        c.face('Mara Vale', 'Leo');
        c.face('Reno', 'Leo');
        yield c.shot('two', 'Mara Vale', 'Leo');
        yield c.say('Mara Vale', 'You came. Good.');
        yield c.say('Mara Vale', 'He was not invited.');
        yield c.shot('two', 'Reno', 'Leo');
        yield c.say('Reno', 'Neither were you, Mara. The ledger is mine. So is the money in it.');
        yield c.say('Mara Vale', 'Your money? Page nine says every cent came out of the people who worked for you.');
        yield c.say('Reno', 'It is a piece of paper. Hand it over, and you leave in one piece.');
        yield c.say('Mara Vale', 'Leo. You decide.');
        choice = yield c.choose(['Give the ledger to Reno.', 'Give it to Mara.', 'Burn it.'], {
          q: 'Who gets the ledger?',
          id: 'vr4',
        });
        SV.finale = choice;
        save();
        const L =
          [
            [
              ['Reno', 'Smart. Cash keeps an island quiet, and I like it quiet.'],
              ['Mara Vale', 'Then the island belongs to him again. Another year of toll and silence.'],
              'The book is in his hands. The island keeps its secret.',
            ],
            [
              ['Mara Vale', 'Everyone in this town who was robbed will get a name and a figure.'],
              ['Reno', 'You made a choice, Leo. Do not make me regret it.'],
              'The book is in her hands. The island will hear the truth.',
            ],
            [
              ['Leo', 'The flames are small, and the paper goes quickly.'],
              ['Reno', 'You fool. That was worth more than this island!'],
              'The book is ash. The island starts over.',
            ],
          ][choice] || [];
        for (const l of L.slice(0, 2)) yield c.say(l[0], l[1]);
        if (choice == 2) yield c.say('Mara Vale', 'Now we both start from nothing.');
        yield c.card('STREETWEIGHT', 'Vista Real', [L[2]], { t: 5, black: 1 });
        c.hideCard();
      });
      m.reward(2500, 400);
      if (window.SWEV && SWEV.emit) SWEV.emit('vista:done', { choice });
    },
  });
})();
