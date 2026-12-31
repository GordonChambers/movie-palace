/* The ways in. Eight kinds of door; every term has its own card, colours and line.
   id | name | how it reads on the marquee | description | palette (room and number) | backdrop | emblem | lettering */
const FACETS = {
  mood: { name: 'Mood', plural: 'Moods', ask: 'How should it feel?', any: 'any mood' },
  story: { name: 'Story', plural: 'Stories', ask: 'What happens?', any: 'anything' },
  place: { name: 'Place', plural: 'Places', ask: 'Where does it take you?', any: 'anywhere' },
  when: { name: 'Set in', plural: 'Times it is set', ask: 'When is the story set?', any: 'any time' },
  look: { name: 'Look and sound', plural: 'Looks and sounds', ask: 'What does it look and sound like?', any: 'any look' },
  night: { name: 'Occasion', plural: 'Occasions', ask: 'What sort of night is it?', any: 'any night' },
  made: { name: 'Made in', plural: 'Decades', ask: 'When was it made?', any: 'any year' },
  room: { name: 'Room', plural: 'Rooms', ask: 'Which room?', any: 'any room' },
};
const T = (facet, rows) => rows.trim().split('\n').map(r => { const [id, name, sign, line, pal, comp, emblem, face] = r.split('|'); const m = pal.match(/([a-z]+)(\d)/); return { facet, id, name, sign, line, pal: PALS[m[1]][+m[2]], comp, emblem, face: FACE[face] }; });
const TERMS = [
  ...T('mood', `
witty|Witty|witty|People who are quicker than you, being quick at each other.|romcom0|burst|champagne|romcom
dreamy|Dreamy|dreamy|Films that move the way you do when you're half asleep.|fantasy1|moonrise|carpet|heartbreak
tense|Tense|tense|Shoulders up, breath held, tea going cold.|suspense0|blinds|clock|suspense
bleak|Bleak|bleak|No comfort offered. Sometimes that's the comfort.|noir0|rain|tree|caper
exuberant|Exuberant|exuberant|Films with too much energy to stay in their seats.|musical2|burst|tophat|musical
bittersweet|Bittersweet|bittersweet|You'll smile, and then you'll look out of a window for a while.|heartbreak1|rain|umbrella|heartbreak
eerie|Eerie|eerie|Nothing has happened yet. That's what's wrong.|horror1|moonrise|candle|horror
tender|Tender|tender|Films that handle people carefully.|heartbreak2|scallop|gloves|heartbreak
rousing|Rousing|rousing|For the bit where everyone in the row sits up.|epic0|burst|sword|epic
mischievous|Mischievous|mischievous|A film with one eyebrow raised.|comedy2|checker|cat|comedy
dizzying|Dizzying|dizzying|Hold on to the armrests. The floor may move.|suspense1|rings|spiral|scifi
cosy|Cosy|cosy|Lamps lit, door shut, good company inside.|romcom2|snow|teapot|fantasy
cool|Cool|cool|Nobody hurries, nobody explains, everybody's coat hangs well.|caper2|beams|shades|noir
savage|Savage|savage|Teeth out. Some of these are comedies.|horror2|tilt|tiger|horror`),
  ...T('story', `
unlikely|An unlikely couple|two people who shouldn't get on|Heiress and hack, robot and robot, missionary and drunk. Give it time.|romcom1|arch|cuffs|romcom
heist|One last job|one last job|There's a plan. Everyone knows their part. It won't go like that.|caper0|rings|jewel|caper
revenge|Revenge|revenge|Somebody has been wronged, and has kept a list.|western0|tilt|knife|western
coming-of-age|Growing up|growing up|The year, the summer or the one bad night after which nothing's the same size.|fantasy2|horizon|kite|fantasy
mistaken|Mistaken identity|mistaken identity|One small mix-up that nobody clears up in time.|comedy1|scallop|bouquet|comedy
journey|A long journey|a long journey|The far place matters less than who's in the next seat.|epic1|road|suitcase|epic
wrong-man|The wrong man|the wrong man|He didn't do it, and he hasn't time to explain.|suspense3|road|phone|suspense
underdog|The underdog|an underdog|Terrible odds. That's rather the point.|epic2|burst|ladder|epic
obsession|Obsession|obsession|They could stop at any time. They will not stop.|suspense1|rings|eye|suspense
double-life|A double life|a double life|Two names, two wardrobes, one very tiring week.|caper3|arch|key|caper
found-family|A found family|a found family|People nobody else wanted, wanting each other.|fantasy0|snow|house|fantasy
against-clock|Against the clock|a race against the clock|Tick.|western1|burst|watch|western
rise-fall|Rise and fall|a rise and a fall|Up the stairs in a new suit, down them without it.|caper1|stairs|coronet|caper
forbidden|Forbidden love|forbidden love|Everything is against it except the two of them.|heartbreak0|curtain|rose|heartbreak
haunted|Haunted by the past|something they can't forget|It was a long time ago. It's in the next room.|horror3|arch|painting|horror
survival|Survival|staying alive|One thing on the list today.|scifi0|waves|flame|scifi
con|A long con|a long con|If you're wondering who's being fooled, it's you.|caper2|checker|cards|caper
riddle|A riddle|a riddle|Something doesn't add up, and someone can't leave it alone.|noir2|blinds|binoculars|noir
outsider|The outsider|an outsider|Everyone else seems to have been given the instructions.|scifi1|snow|window|scifi
stranger|A stranger arrives|a stranger in town|The door opens. Heads turn. The piano stops.|western3|horizon|hat|western
showbiz|Show business|show business|Backstage, under the lights, and waiting by the telephone.|musical0|curtain|mic|musical`),
  ...T('place', `
la|Los Angeles|Los Angeles|Palm trees, swimming pools and bad intentions.|noir3|horizon|palm|noir
sf|San Francisco|San Francisco|Fog, hills, and somebody following somebody.|suspense1|waves|bridge|suspense
ny|New York|New York|Eight million stories, and most of them live upstairs from you.|musical1|skyline|key|musical
chi|Chicago|Chicago|Jazz, gangs, and brothers in dark suits.|caper2|skyline|bass|caper
west|The Old West|the West|A lot of sky, a little law.|western0|horizon|wagon|western
usa|The rest of America|small-town America|Main streets, motels and one road out.|western2|road|car|western
latin|South America|South America|Hot roads and higher stakes.|epic2|burst|truck|epic
uk|Britain and Ireland|Britain and Ireland|Moors, manors, chimneys and railway tea.|suspense0|rain|teapot|suspense
paris|France|France|Rooftops, cafés, and love turning up at the wrong time.|heartbreak1|arch|cup|heartbreak
italy|Italy|Italy|Sun on stone, and someone on a scooter.|epic0|arch|scooter|epic
europe|Middle Europe and the north|old Europe|Castles, trains, snow and borders.|horror1|moonrise|hotel|horror
africa|Africa and the Middle East|the desert|Sand, stars, and a bar where everyone's waiting.|epic2|horizon|camel|epic
india|India|India|Bigger, louder, longer, and with better dancing.|musical2|burst|tiger|musical
japan|Japan|Japan|Rain on a wooden roof, and enormous feeling held very still.|fantasy2|rain|lantern|fantasy
asia|East and South-East Asia|East Asia|Neon hallways, great houses, swords on rooftops.|heartbreak0|stairs|noodles|heartbreak
oz|Australia and New Zealand|Australia or New Zealand|Heat, humour, and a very good chance of a bus.|western1|horizon|bus|comedy
sea|At sea|the middle of the ocean|Nowhere to go but the deck, and each other.|epic1|waves|liner|epic
space|Outer space|outer space|Quiet out there. Very quiet.|scifi1|rings|planet|scifi
nowhere|Places on no map|a place on no map|Oz, Freedonia, Florin, Metropolis. No visa required.|fantasy3|scallop|rainbow|fantasy`),
  ...T('when', `
longago|Long ago|the days of swords|Chariots, longbows, samurai and coconuts.|epic0|arch|bow|epic
c1800|The 1700s and 1800s|the age of sail and saddle|Candles, corsets and cavalry.|western3|waves|ship|western
c1900|1900 to 1919|the turn of the century|The last long summers, and what came after them.|heartbreak2|arch|carpet|heartbreak
twenties|The 1920s and 30s|the 1920s and 30s|Jazz, breadlines and very good hats.|musical3|burst|barrel|musical
forties|The 1940s|the 1940s|Blackout curtains, platform goodbyes, long shadows.|noir1|beams|plane|noir
mid|The 1950s and 60s|the 1950s and 60s|New kitchens, old secrets.|comedy3|checker|car|comedy
late|The 1970s, 80s and 90s|the 1970s to 90s|Before everyone had a phone, so plots still worked.|scifi2|tilt|reels|scifi
now|Here and now|the present day|Roughly now, give or take a phone.|caper0|skyline|camera|caper
future|The future|the future|Going about as well as you'd expect.|scifi0|rings|gear|scifi
never|Once upon a time|once upon a time|No date given. Probably a Thursday.|fantasy1|moonrise|gate|fantasy`),
  ...T('look', `
bw|Black and white|in black and white|Proof that colour was optional.|suspense2|checker|snapshot|suspense
shadows|Silver and shadow|full of shadows|Half the face is missing, and it's the half you want.|noir0|blinds|lamp|noir
technicolor|Drenched in colour|drenched in colour|Colour used like an instrument, and played loudly.|musical1|scallop|orchid|musical
neon|Lit by neon|lit by neon|Wet streets, pink light, nobody home.|scifi2|rain|lights|scifi
dreamworlds|Built dream worlds|built like a dream|Nobody found this place. Somebody made it, with paint and nerve.|fantasy1|stairs|stairway|fantasy
wide-open|Wide open spaces|with a very big sky|Shot for the largest screen in town. Sit close.|western0|horizon|mountain|western
lived-in|Lived-in and real|that feels like real life|Peeling paint, real kitchens, people who talk over each other.|heartbreak3|arch|shirt|heartbreak
drawn|Animated|that's animated|Made one patient picture at a time.|fantasy0|scallop|popup|fantasy
crackling|Crackling talk|with crackling talk|Turn the subtitles on. You'll miss the good ones otherwise.|romcom0|tilt|bubble|romcom
songs|Full of songs|full of songs|Somebody is about to sing. Let them.|musical0|beams|piano|musical
silent|Silent|without a word|No talking. You won't notice after ten minutes.|comedy0|curtain|projector|comedy
oneplace|All in one place|set all in one place|One house, one train, one ship, one very long night.|horror3|blinds|door|horror
shuffled|Told out of order|told out of order|Beginning, middle and end, though not necessarily today.|caper1|rings|blocks|caper
rugpull|Keeps a secret|that keeps a secret|Read nothing. Tell no one. Go in cold.|suspense3|curtain|stamp|suspense`),
  ...T('night', `
date|Date night|for date night|Something to talk about on the walk home.|heartbreak0|skyline|noodles|romcom
kids|With the kids|for the whole family|Tested on people who can't sit still.|fantasy0|burst|puppet|fantasy
sunday|Rainy Sunday|for a rainy Sunday|Blanket, biscuits, no plans.|romcom3|rain|cup|romcom
midnight|Lights off, near midnight|for midnight|Best watched when the house is quiet and you'd rather it weren't.|horror1|moonrise|bat|horror
cry|A good cry|for a good cry|Tissues are on the arm of your seat.|heartbreak1|waves|letter|heartbreak
friends|Loud with friends|for a loud night in|Better with a full sofa.|comedy1|burst|cake|comedy
argue|Something to argue about|to argue about after|Leave time for the kitchen-table debate.|caper1|checker|newspaper|caper
early|In bed by ten|in bed by ten|Ninety-five minutes or less. They didn't waste any.|suspense3|snow|moon|fantasy
long|Make an evening of it|for a whole evening|Two and a half hours and up. Interval recommended.|epic3|curtain|champagne|epic`),
  ...T('made', `
1920s|The 1920s|the 1920s|Silent, daring, and already inventing nearly everything.|comedy0|checker|projector|comedy
1930s|The 1930s|the 1930s|Sound arrives, and nobody stops talking or dancing.|musical3|stairs|tophat|musical
1940s|The 1940s|the 1940s|Shadows lengthen. Everyone has a past.|noir1|blinds|lamp|noir
1950s|The 1950s|the 1950s|Wider screens, richer colour, nerves underneath.|suspense0|rings|saucer|scifi
1960s|The 1960s|the 1960s|The old rules are politely taken down and set on fire.|romcom2|scallop|scooter|romcom
1970s|The 1970s|the 1970s|Trust no one, and wear a wide collar.|western0|burst|reels|caper
1980s|The 1980s|the 1980s|Synthesisers, spaceships and very big hearts.|scifi1|tilt|guitar|scifi
1990s|The 1990s|the 1990s|Clever, talky and dressed in black.|caper0|tilt|briefcase|caper
2000s|The 2000s|the 2000s|The whole world turns up at once.|fantasy2|horizon|compass|fantasy
2010s|The 2010s|the 2010s|Old kinds of film, taken apart and lovingly rebuilt.|heartbreak3|arch|hotel|heartbreak
2020s|The 2020s|the 2020s|Still being written.|epic3|beams|camera|epic`),
];
const TERM = Object.fromEntries(TERMS.map(t => [t.facet + '-' + t.id, t]));
for (const t of TERMS) { t.key = t.facet + '-' + t.id; t.films = FILMS.filter(f => f[t.facet].includes(t.id)); }

/* The rooms. bg, ink, soft (raised surface), accent, on (text on the accent). */
const ROOMS = [
  { id: 'noir', name: 'The Rain Room', kind: 'Film noir and its grandchildren', sign: 'a noir', line: 'It is always two in the morning in here, and it has just started to rain.', c: ['#0d1722', '#f1e6c8', '#182838', '#f2c667', '#1a1205'], opp: 'romcom',
    guide: [['Listen for the voice', 'Somebody is telling you this story afterwards, and they sound tired. Ask yourself where they\'re sitting while they say it.'], ['Watch the blinds', 'Stripes of light across a face mean a cage. When the stripes fall on the hero, worry.'], ['Count the cigarettes', 'Who lights whose, and who lets the match burn down. Half the love scenes are done this way.'], ['Mind the staircase', 'Nobody in noir ever goes up one to be happier.']],
    shelves: [['Private eyes and policemen', 'They only wanted to know who did it.', f => f.story.includes('riddle')], ['Fools for love', 'They knew better. They went anyway.', f => f.story.includes('obsession') || f.story.includes('forbidden')], ['The grandchildren', 'Made after 1970, still in the same coat.', f => f.year >= 1970]] },
  { id: 'romcom', name: 'The Champagne Suite', kind: 'Romantic and screwball comedy', sign: 'a romance', line: 'Table for two. They can\'t stand each other. Give it an hour and a half.', c: ['#fbe5d6', '#4a1626', '#fff6ec', '#b3243b', '#fff7ea'], opp: 'noir',
    guide: [['Trust the bickering', 'If two people are rude to each other this quickly and this well, it\'s settled. Everything after is paperwork.'], ['Pity the other man', 'He\'s decent, he\'s solvent, he has booked the honeymoon. He hasn\'t a hope.'], ['Look at who is running', 'The best of these let the woman be faster, funnier and a few steps ahead.'], ['Wait for the quiet', 'Between the jokes there\'s one scene where someone stops being clever. That\'s the film.']],
    shelves: [['Screwball', 'Fast talk from the 1930s and 40s.', f => f.year < 1950], ['Champagne with a bitter note', 'Lovely, and it stings a little.', f => f.mood.includes('bittersweet')], ['Still falling', 'Meet-cutes since the 1980s.', f => f.year >= 1980]] },
  { id: 'musical', name: 'The Starlight Stage', kind: 'Musicals, dance and backstage dreams', sign: 'a musical', line: 'The orchestra is tuning up, and you seem to be wearing the right shoes.', c: ['#3a0a3a', '#ffe9b8', '#551050', '#ffb52e', '#3a0a1c'], opp: 'suspense',
    guide: [['Find the first song', 'It tells you what the hero wants. Everything else is the price.'], ['Watch the feet', 'If the camera keeps the whole body in frame, the dancers are showing off, and they\'ve earned it.'], ['Notice who can\'t sing', 'Someone in the story always says they can\'t. Don\'t believe them.'], ['Mind the join', 'The best part of any musical is the second when talking is no longer enough.']],
    shelves: [['Happy feet', 'Guaranteed to improve your posture.', f => f.mood.includes('exuberant')], ['Songs that break your heart', 'The ones where the last number hurts.', f => f.room.includes('heartbreak') || f.mood.includes('bittersweet')], ['Backstage', 'The show must go on, and it might not.', f => f.story.includes('showbiz')]] },
  { id: 'horror', name: 'The House on the Hill', kind: 'Monsters, ghosts and bad neighbours', sign: 'a horror film', line: 'Do come in. The lights went out a while ago, but we know the way.', c: ['#0a130f', '#e9edc4', '#17261c', '#b9d43a', '#0f1605'], opp: 'comedy',
    guide: [['Pity the monster', 'The old ones nearly always do. Look at the eyes, not the claws.'], ['Watch the empty part of the picture', 'If someone\'s standing on the left, there\'s a reason the right is empty.'], ['Notice what isn\'t shown', 'A shadow, a sound, a door. You\'re doing the work, and you\'re good at it.'], ['Ask what it\'s really about', 'Grief, mothers, neighbours, houses you can\'t afford. The ghost is only the messenger.']],
    shelves: [['By candlelight', 'Black and white, and better for it.', f => f.bw], ['It\'s the house', 'Don\'t move in. Don\'t even view it.', f => f.look.includes('oneplace')], ['Monsters who need a hug', 'Lonely, mostly.', f => f.story.includes('outsider')]] },
  { id: 'western', name: 'The Painted Desert', kind: 'Westerns, classic and crooked', sign: 'a western', line: 'Hitch your horse. There\'s coffee, there\'s a card game, and there\'s a man in the doorway.', c: ['#f8dfae', '#3c140c', '#fff0cf', '#a3301f', '#fff0d0'], opp: 'scifi',
    guide: [['Look at the doorways', 'Inside is home, outside is freedom. The hero is usually standing exactly between.'], ['Listen to the quiet', 'Boots, a fly, a gate. The gunfight takes two seconds and the waiting takes ten minutes, and the waiting is the good bit.'], ['Ask whose land it was', 'The later films do. Some of the earlier ones are nervous about it.'], ['Check the hat', 'Forget white and black. Look at how clean it is.']],
    shelves: [['Trouble rides in', 'Someone new in town, or someone back for something.', f => f.story.includes('stranger') || f.story.includes('revenge')], ['Good company', 'Partners, posses and people sharing a coach.', f => f.story.includes('found-family') || f.story.includes('unlikely') || f.mood.includes('witty')], ['After the legend', 'Made since 1965, with the shine rubbed off.', f => f.year >= 1965]] },
  { id: 'scifi', name: 'The Observatory', kind: 'Science fiction', sign: 'a science fiction film', line: 'Something has answered. It would like to know what you meant.', c: ['#08213a', '#eaf6df', '#12385a', '#ff7a45', '#2a0d04'], opp: 'western',
    guide: [['Look for the date', 'Every future is about the year it was made. Work out what they were frightened of.'], ['Trust the quiet machine', 'Actually, don\'t.'], ['Watch the visitor', 'They\'re nearly always better behaved than we are.'], ['Find the smallest thing on screen', 'A plant, a photograph, a music box. The spaceship is there to carry it.']],
    shelves: [['Visitors', 'They came here.', f => f.story.includes('stranger') || ['close-encounters', 'arrival', 'body-snatchers', 'the-iron-giant'].includes(f.id)], ['A long way from home', 'We went there.', f => f.place.includes('space')], ['Inside your head', 'The furthest place of all.', f => f.look.includes('shuffled') || f.look.includes('rugpull') || f.story.includes('haunted')]] },
  { id: 'epic', name: 'The Map Room', kind: 'Adventure and epics', sign: 'an epic', line: 'Sharpen your pencil, pack a hat, and don\'t trust the third man on the left.', c: ['#fbe8c0', '#3e160c', '#fff6dd', '#a3301f', '#fff2d6'], opp: 'heartbreak',
    guide: [['Follow the horizon', 'High or low, busy or bare. The good ones tell you who\'s winning by where the sky is.'], ['Count the extras', 'Before computers, all of those were people, and somebody had to give them lunch.'], ['Watch the second in command', 'The hero has the speech. The friend has the best lines.'], ['Take the interval', 'Anything over three hours was built around one. Go and stretch.']],
    shelves: [['Swords, arrows and sails', 'Set before 1900.', f => ['longago', 'c1800'].includes(f.when[0])], ['Against terrible odds', 'Outnumbered, and rather cheerful about it.', f => f.story.includes('underdog') || f.story.includes('survival')], ['Three hours and worth it', 'Or near enough. Bring sandwiches.', f => f.mins >= 150]] },
  { id: 'suspense', name: 'The Night Train', kind: 'Mystery and suspense', sign: 'a thriller', line: 'Ten to midnight. One of your fellow passengers isn\'t who they say. It may be you.', c: ['#1b1d42', '#fbeed2', '#2b2e60', '#ef7a3a', '#260d02'], opp: 'musical',
    guide: [['Notice what you know', 'If you know about the bomb and they don\'t, that\'s suspense. If nobody knows, that\'s only a bang.'], ['Watch the props', 'A key, a glass, a pair of spectacles. If the camera visits something twice, it matters.'], ['Suspect the helpful one', 'Why are they so helpful?'], ['Catch yourself', 'At some point you\'ll want the wrong person to get away with it. That was done to you on purpose.']],
    shelves: [['Hitchcock\'s carriage', 'One director, reserved seating.', f => f.director === 'Alfred Hitchcock'], ['Somebody is lying', 'Riddles, schemes and family gatherings.', f => f.story.includes('con') || f.look.includes('rugpull')], ['Nerves of string', 'Not for the end of a long day.', f => f.mood.includes('tense') && (f.mood.includes('bleak') || f.mood.includes('savage') || f.mood.includes('eerie'))]] },
  { id: 'fantasy', name: 'The Cloud Theatre', kind: 'Fantasy, fairy tales and animation', sign: 'a fantasy', line: 'Mind the edge of the cloud. The balloon leaves whenever you\'re ready.', c: ['#e9e2fb', '#251c52', '#fbf8ff', '#c43b6d', '#fff6f8'], opp: 'caper',
    guide: [['Check the rules', 'Don\'t eat the food, don\'t look back, be home by midnight. Then watch someone break one.'], ['Look at the backgrounds', 'Pause anywhere. Somebody painted that.'], ['Take the frightening parts seriously', 'Children do. It\'s why they trust these films.'], ['Notice who can see it', 'It\'s usually the youngest, the loneliest, or the dog.']],
    shelves: [['Drawn and painted', 'One picture at a time.', f => f.look.includes('drawn')], ['Through the wrong door', 'Worlds behind the wall, down the hole and up the stairs.', f => ['nowhere'].includes(f.place[0]) || f.mood.includes('dreamy')], ['Gentle giants and odd ones out', 'Large, strange, and only want a friend.', f => f.story.includes('outsider') || f.story.includes('found-family')]] },
  { id: 'heartbreak', name: 'The Rose Balcony', kind: 'Love, longing and good crying', sign: 'a heartbreaker', line: 'There\'s a moon, there\'s a violin, and there\'s a train at a quarter to.', c: ['#4b1530', '#fde6d8', '#64203f', '#f5a9a2', '#3a0a1c'], opp: 'epic',
    guide: [['Watch the hands', 'A glove, a sleeve, a shoulder for one second. These films spend all their courage there.'], ['Look at the windows', 'Someone is always on the wrong side of one.'], ['Listen for what isn\'t said', 'The big speech comes in the third-best version. The best just says goodbye politely.'], ['Let it work', 'You know it\'s happening. It\'ll happen anyway.']],
    shelves: [['Impossible', 'Wrong time, wrong place, wrong side of the street.', f => f.story.includes('forbidden')], ['Under ninety-five minutes of ruin', 'Efficient.', f => f.mins <= 95], ['Lately', 'Hearts broken this century.', f => f.year >= 2000]] },
  { id: 'comedy', name: 'The Custard Stage', kind: 'Comedy, clowns and nonsense', sign: 'a comedy', line: 'The ladder is safe. The bucket is safe. Please stand just there.', c: ['#ffd84a', '#2b1a12', '#fff3c0', '#b8261c', '#fffbe9'], opp: 'horror',
    guide: [['Watch the straight face', 'The one who isn\'t laughing is doing the hardest job in the building.'], ['Look behind them', 'The best joke is often going on at the back, and nobody will tell you.'], ['Count to three', 'Once is an accident, twice is a pattern, three times is the joke. The great ones go for four.'], ['Notice the bruises', 'Most of these are about people with no money. That\'s why they\'re still funny.']],
    shelves: [['Without a word', 'Silent, or very nearly.', f => f.look.includes('silent') || f.id === 'playtime'], ['Straight-faced nonsense', 'Delivered with total confidence.', f => f.mood.includes('mischievous') && f.mood.some(m => ['savage', 'exuberant', 'dizzying'].includes(m))], ['Funny, then not', 'You\'ll be laughing and then you\'ll notice.', f => f.mood.includes('bittersweet') || f.mood.includes('bleak') || f.mood.includes('tender')]] },
  { id: 'caper', name: 'The Vault', kind: 'Heists, gangsters and con artists', sign: 'a caper', line: 'Gloves on. Voices down. If anyone asks, you\'re here about the drains.', c: ['#17221c', '#f0ebcf', '#24352b', '#d9a441', '#1a1204'], opp: 'fantasy',
    guide: [['Learn the crew', 'Everyone gets one skill and one flaw. The flaw goes off in the third act.'], ['If you hear the plan, it\'ll fail', 'If they won\'t tell you the plan, it\'ll work.'], ['Watch the clock', 'And the night guard, and his sandwich.'], ['Look at the money', 'Notice how seldom anyone gets to spend it.']],
    shelves: [['The job', 'A plan, a crew, a locked door.', f => f.story.includes('heist')], ['The family business', 'Rising, and the other thing.', f => f.story.includes('rise-fall')], ['The pleasure of being fooled', 'Hold on to your watch.', f => f.story.includes('con') || f.mood.includes('mischievous')]] },
];
const ROOM = Object.fromEntries(ROOMS.map(r => [r.id, r]));
for (const r of ROOMS) { r.films = FILMS.filter(f => f.room.includes(r.id)); r.face = FACE[r.id]; TERM['room-' + r.id] = { facet: 'room', id: r.id, key: 'room-' + r.id, name: r.name, sign: r.sign, line: r.line, films: r.films, room: r }; }
/* Moods that sit across the hall from each other. */
const ACROSS = { witty: 'bleak', bleak: 'cosy', dreamy: 'witty', tense: 'cosy', exuberant: 'eerie', bittersweet: 'mischievous', eerie: 'exuberant', tender: 'savage', rousing: 'dreamy', mischievous: 'bittersweet', dizzying: 'tender', cosy: 'dizzying', cool: 'exuberant', savage: 'tender' };
/* Words people actually type, pointed at the shelves. */
const SAY = {
  'mood-witty': 'funny clever smart banter snappy sharp', 'mood-dreamy': 'dream dreamlike hypnotic slow floaty magical surreal', 'mood-tense': 'suspenseful nerve gripping edge thrilling nail-biting', 'mood-bleak': 'dark grim depressing hopeless downbeat', 'mood-exuberant': 'joyful happy fun upbeat cheerful joyous energetic', 'mood-bittersweet': 'sad melancholy wistful nostalgic moving', 'mood-eerie': 'creepy spooky scary haunting unsettling frightening', 'mood-tender': 'gentle sweet kind warm', 'mood-rousing': 'inspiring uplifting stirring exciting thrilling', 'mood-mischievous': 'silly playful naughty cheeky funny goofy', 'mood-dizzying': 'trippy mind-bending weird crazy wild', 'mood-cosy': 'cozy comfort comforting snug feel-good warm', 'mood-cool': 'stylish slick', 'mood-savage': 'violent brutal vicious biting',
  'story-unlikely': 'couple opposites odd-couple', 'story-heist': 'heist robbery bank robbers thief thieves steal', 'story-revenge': 'vengeance avenge', 'story-coming-of-age': 'teenager teen childhood growing school', 'story-mistaken': 'mix-up mistaken', 'story-journey': 'road trip travel quest voyage', 'story-wrong-man': 'innocent fugitive framed', 'story-underdog': 'odds', 'story-obsession': 'obsessed obsessive', 'story-double-life': 'undercover disguise secret spy', 'story-found-family': 'friendship friends team', 'story-against-clock': 'clock race countdown', 'story-rise-fall': 'ambition downfall', 'story-forbidden': 'star-crossed affair', 'story-haunted': 'past grief memory', 'story-survival': 'survive', 'story-con': 'con conman swindle hustle hustlers', 'story-riddle': 'mystery whodunit investigation murder puzzle', 'story-outsider': 'misfit loner outcast', 'story-stranger': 'stranger visitor', 'story-showbiz': 'hollywood theatre stage actor actress backstage band',
  'place-la': 'la hollywood', 'place-sf': '', 'place-ny': 'nyc manhattan brooklyn', 'place-uk': 'england english britain british london scotland ireland irish dublin', 'place-paris': 'paris french france', 'place-italy': 'italian rome venice sicily', 'place-europe': 'vienna berlin german germany sweden swedish spain budapest', 'place-africa': 'desert africa arabia egypt', 'place-india': 'indian bollywood', 'place-japan': 'japanese tokyo', 'place-asia': 'korea korean seoul hong kong china chinese singapore', 'place-oz': 'australian aussie sydney melbourne outback zealand kiwi', 'place-sea': 'ship boat ocean sea cruise', 'place-space': 'planet planets', 'place-latin': 'brazil brazilian rio', 'place-west': 'texas wyoming arizona', 'place-nowhere': 'imaginary kingdom fairyland',
  'when-longago': 'medieval ancient knights samurai roman', 'when-c1800': 'victorian napoleonic', 'when-c1900': 'edwardian', 'when-twenties': 'prohibition depression', 'when-forties': 'wartime war ww2 wwii', 'when-future': 'futuristic dystopia dystopian', 'when-never': 'fairytale fairy-tale',
  'look-bw': 'black-and-white monochrome b&w', 'look-shadows': 'shadowy', 'look-technicolor': 'colourful colorful technicolor bright', 'look-neon': 'neon', 'look-dreamworlds': 'sets', 'look-wide-open': 'landscape landscapes scenery', 'look-lived-in': 'realistic gritty', 'look-drawn': 'animated animation cartoon cartoons', 'look-crackling': 'dialogue talky', 'look-songs': 'songs singing sing music', 'look-silent': 'silent', 'look-oneplace': 'single-location confined claustrophobic', 'look-shuffled': 'nonlinear non-linear flashbacks', 'look-rugpull': 'twist twists twisty surprise',
  'night-date': 'date', 'night-kids': 'kids children family', 'night-sunday': 'sunday rainy lazy', 'night-midnight': 'midnight', 'night-cry': 'cry weepie tearjerker tears', 'night-friends': 'party', 'night-argue': 'thought-provoking deep', 'night-early': 'short quick', 'night-long': 'long',
  'room-noir': 'noir ', 'room-romcom': 'romcom rom-com romantic romance love', 'room-musical': 'musical musicals dance dancing', 'room-horror': 'horror monster monsters ', 'room-western': 'western westerns cowboy cowboys', 'room-scifi': 'sci-fi scifi science-fiction', 'room-epic': 'epic epics adventure swashbuckler', 'room-suspense': 'thriller thrillers suspense', 'room-fantasy': 'fantasy magic', 'room-heartbreak': 'weepy heartbreaking melodrama sad love romance romantic tragic', 'room-comedy': 'comedy comedies hilarious slapstick', 'room-caper': 'caper gangster gangsters mafia mob crime',
};
/* Things people ask for by name. word (and its other forms) | the films that have one in a big way. */
const THINGS = [
  ['vampire vampires dracula', 'nosferatu let-the-right-one-in what-we-do-in-the-shadows'],
  ['ghost ghosts haunted', 'the-innocents the-shining the-babadook rebecca'],
  ['robot robots android androids', 'metropolis wall-e the-iron-giant blade-runner alien star-wars forbidden-planet the-day-the-earth-stood-still'],
  ['alien aliens ufo ufos', 'alien arrival close-encounters the-day-the-earth-stood-still body-snatchers star-wars'],
  ['spaceship spaceships astronaut astronauts', 'alien 2001-a-space-odyssey solaris wall-e star-wars forbidden-planet'],
  ['train trains railway', 'the-lady-vanishes the-general once-upon-a-time-in-the-west north-by-northwest brief-encounter the-39-steps some-like-it-hot'],
  ['detective detectives sleuth cop cops police', 'the-big-sleep laura chinatown the-maltese-falcon la-confidential blade-runner knives-out vertigo heat touch-of-evil m memento'],
  ['wedding weddings bride', 'the-philadelphia-story muriels-wedding palm-springs the-godfather moonstruck the-princess-bride'],
  ['christmas xmas', 'its-a-wonderful-life the-shop-around-the-corner edward-scissorhands the-umbrellas-of-cherbourg the-apartment toy-story'],
  ['dance dancer dancers dancing ballet', 'the-red-shoes suspiria top-hat singin-in-the-rain 42nd-street west-side-story rrr la-la-land'],
  ['band rock jazz musician musicians', 'sing-street the-blues-brothers la-la-land some-like-it-hot'],
  ['time_loop timeloop loop', 'groundhog-day palm-springs'],
  ['samurai swordfight swords sword', 'seven-samurai crouching-tiger robin-hood the-princess-bride'],
  ['shark sharks', 'jaws'], ['bear bears', 'paddington-2'], ['cat cats', 'cat-people alien'], ['tiger tigers', 'rrr'],
  ['prison jail escape', 'the-great-escape paddington-2 rio-bravo the-grand-budapest-hotel'],
  ['war wartime soldiers', 'casablanca the-great-escape lawrence-of-arabia the-general a-matter-of-life-and-death dr-strangelove the-umbrellas-of-cherbourg pans-labyrinth duck-soup the-african-queen master-and-commander'],
  ['newspaper journalist reporter reporters', 'his-girl-friday it-happened-one-night roman-holiday the-philadelphia-story'],
  ['writer writers screenwriter author', 'sunset-boulevard in-a-lonely-place the-third-man the-shining moulin-rouge knives-out'],
  ['sheriff marshal gunfight gunslinger', 'high-noon rio-bravo unforgiven true-grit shane'],
  ['casino gambling gamblers', 'oceans-eleven the-sting mccabe-and-mrs-miller'],
  ['giant giants monsters monster', 'king-kong frankenstein bride-of-frankenstein the-iron-giant my-neighbor-totoro the-babadook pans-labyrinth beauty-and-the-beast'],
  ['dream dreams', 'inception mulholland-drive eternal-sunshine the-wizard-of-oz spirited-away'],
  ['mother mothers mum mom', 'the-babadook white-heat psycho everything-everywhere now-voyager'],
  ['car cars chase chases', 'fury-road the-blues-brothers the-italian-job drive'],
  ['hotel hotels motel', 'the-shining the-grand-budapest-hotel psycho some-like-it-hot'],
  ['drag', 'priscilla some-like-it-hot'],
  ['spy spies', 'north-by-northwest the-39-steps the-lady-vanishes charade'],
  ['gangster gangsters mafia mob', 'the-godfather goodfellas the-public-enemy white-heat some-like-it-hot pulp-fiction city-of-god la-confidential'],
  ['bank_robbery bank_robbers', 'bonnie-and-clyde heat butch-cassidy'],
  ['jewels jewel diamond diamonds necklace', 'rififi the-asphalt-jungle trouble-in-paradise titanic'],
  ['serial_killer serial_killers', 'm psycho'],
  ['computers computer ai artificial_intelligence', '2001-a-space-odyssey the-matrix wall-e blade-runner'],
  ['scientist scientists mad_scientist', 'frankenstein bride-of-frankenstein young-frankenstein metropolis dr-strangelove forbidden-planet'],
  ['witch witches wizard wizards', 'the-wizard-of-oz spirited-away holy-grail'],
  ['princess princesses', 'roman-holiday the-princess-bride star-wars the-thief-of-bagdad'],
  ['toys toy puppet puppets', 'toy-story pinocchio'],
  ['nanny governess', 'mary-poppins the-innocents'],
  ['servants servant maid maids housekeeper', 'the-handmaiden parasite rebecca'],
  ['singer singers nightclub', 'cabaret moulin-rouge the-blues-brothers sing-street'],
  ['cricket', 'lagaan the-lady-vanishes'],
  ['memory memories amnesia', 'memento eternal-sunshine mulholland-drive'],
  ['trial trials lawyer lawyers court courtroom', 'the-castle m kind-hearts-and-coronets a-matter-of-life-and-death'],
  ['photographer photographers', 'rear-window city-of-god roman-holiday'],
  ['letters letter', 'letter-from-an-unknown-woman the-shop-around-the-corner'],
  ['leopard panther', 'bringing-up-baby cat-people'], ['apes ape gorilla', 'king-kong 2001-a-space-odyssey'], ['dogs dog', 'the-wizard-of-oz bringing-up-baby the-castle'],
  ['outlaws outlaw bandit bandits', 'butch-cassidy bonnie-and-clyde seven-samurai stagecoach the-good-the-bad-and-the-ugly once-upon-a-time-in-the-west robin-hood'],
  ['planes plane aeroplane airplane airplanes pilot pilots', 'airplane casablanca north-by-northwest a-matter-of-life-and-death raiders'],
  ['treasure gold', 'raiders the-good-the-bad-and-the-ugly the-italian-job'],
  ['island islands', 'king-kong jaws portrait-of-a-lady-on-fire song-of-the-sea master-and-commander'],
  ['jungle', 'king-kong the-african-queen raiders rrr'],
  ['desert deserts', 'lawrence-of-arabia fury-road priscilla palm-springs the-good-the-bad-and-the-ugly once-upon-a-time-in-the-west the-searchers star-wars'],
  ['snow snowy winter', 'the-shining let-the-right-one-in edward-scissorhands its-a-wonderful-life mccabe-and-mrs-miller groundhog-day eternal-sunshine the-grand-budapest-hotel'],
  ['nazis nazi', 'raiders casablanca cabaret the-great-escape'],
  ['nuclear atomic bomb', 'dr-strangelove the-iron-giant'],
  ['divorce', 'his-girl-friday the-philadelphia-story'],
  ['immigrants immigrant', 'the-godfather past-lives everything-everywhere'],
  ['lgbtq lgbt gay lesbian queer', 'brokeback-mountain moonlight portrait-of-a-lady-on-fire the-handmaiden priscilla cabaret everything-everywhere'],
  ['filmmaking moviemaking', 'sunset-boulevard singin-in-the-rain mulholland-drive king-kong'],
].map(([w, f]) => ({ words: w.split(' ').map(x => x.replace(/_/g, ' ')), films: new Set(f.split(' ').filter(x => FILM[x])) }));
