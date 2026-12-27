import type { Look } from '../gfx/sprites';

/** People for the city and the journey. Names are what they do, so they are easy to pick. */
const L = (name: string, look: Look) => ({ name, look });
export const MORE_CAST = {
  hr: L('HR manager', { skin: '#c28d60', hair: '#2a1d17', hairStyle: 'long', top: '#2b3550', bottom: '#2b3550', outfit: 'coat', accent: '#c4386a', badge: true }),
  boss: L('Office boss', { skin: '#b57b4f', hair: '#5a4c48', hairStyle: 'side', top: '#3a3f4e', bottom: '#3a3f4e', outfit: 'coat', accent: '#a3262a', glasses: true, moustache: true }),
  coder: L('Office friend', { skin: '#a86f45', hair: '#1f1716', hairStyle: 'curly', top: '#33415c', bottom: '#3a4a68', outfit: 'tee', accent: '#e8a317', badge: true, phones: true }),
  intern: L('New intern', { skin: '#b57b4f', hair: '#241814', hairStyle: 'pony', top: '#7fb8c4', bottom: '#33415c', outfit: 'shirt', accent: '#e86a8a', bag: 'back', badge: true }),
  inspector: L('Police officer', { skin: '#96613c', hair: '#1f1716', hairStyle: 'bun', top: '#b99a62', bottom: '#a88a54', outfit: 'uniform', accent: '#a3262a' }),
  constable: L('Constable', { skin: '#8a5636', hair: '#2a2020', hairStyle: 'cap', top: '#b99a62', bottom: '#a88a54', outfit: 'uniform', accent: '#8a6a3a', moustache: true }),
  guard: L('Security guard', { skin: '#7d4e30', hair: '#4a4044', hairStyle: 'cap', top: '#3f5a86', bottom: '#2b3a5a', outfit: 'uniform', accent: '#26304a', moustache: true }),
  tte: L('Ticket examiner', { skin: '#a86f45', hair: '#e0dcd4', hairStyle: 'side', top: '#26262e', bottom: '#f4efe2', outfit: 'coat', accent: '#26262e', glasses: true, badge: true }),
  porter: L('Porter', { skin: '#7d4e30', hair: '#3a3030', hairStyle: 'turban', top: '#c4302a', bottom: '#f4efe2', outfit: 'dhoti', accent: '#c4302a', moustache: true }),
  autodriver: L('Auto driver', { skin: '#8a5636', hair: '#241a18', hairStyle: 'short', top: '#b9a26a', bottom: '#5a4a40', outfit: 'shirt', accent: '#8a7648', moustache: true }),
  taxidriver: L('Taxi driver', { skin: '#a86f45', hair: '#2a2020', hairStyle: 'turban', top: '#f4efe2', bottom: '#4a4a56', outfit: 'shirt', accent: '#2f5a9c', beard: true }),
  delivery: L('Delivery rider', { skin: '#a86f45', hair: '#1f1716', hairStyle: 'helmet', top: '#e2521a', bottom: '#33363f', outfit: 'tee', accent: '#e2521a', bag: 'box' }),
  barista: L('Cafe worker', { skin: '#c28d60', hair: '#4a2a1c', hairStyle: 'pony', top: '#f4efe2', bottom: '#33363f', outfit: 'apron', accent: '#2f6b4f' }),
  cook: L('Dhaba cook', { skin: '#96613c', hair: '#3a3030', hairStyle: 'turban', top: '#f4efe2', bottom: '#6b5a4a', outfit: 'apron', accent: '#e2703a', beard: true }),
  waiter: L('Waiter', { skin: '#8a5636', hair: '#241814', hairStyle: 'short', top: '#c4383a', bottom: '#33363f', outfit: 'apron', accent: '#fbf8ec', small: true }),
  landlady: L('PG owner', { skin: '#b57b4f', hair: '#8a8088', hairStyle: 'bun', top: '#5a7a4a', bottom: '#5a7a4a', outfit: 'saree', accent: '#d9695a', glasses: true, bindi: true }),
  roommate: L('Roommate', { skin: '#8a5636', hair: '#1c1412', hairStyle: 'long', top: '#e86a8a', bottom: '#33415c', outfit: 'tee', accent: '#fff4ec' }),
  roommate2: L('Second roommate', { skin: '#c28d60', hair: '#2a1d17', hairStyle: 'scarf', top: '#4d8fa8', bottom: '#3a4a68', outfit: 'kurta', accent: '#2f8f7a', glasses: true }),
  jeweller: L('Jeweller', { skin: '#c99a6c', hair: '#3a2e2c', hairStyle: 'side', top: '#f7f1de', bottom: '#f7f1de', outfit: 'kurta', accent: '#e8c25a', moustache: true, glasses: true }),
  banker: L('Office lady', { skin: '#a86f45', hair: '#241814', hairStyle: 'bun', top: '#2f5a9c', bottom: '#2b3550', outfit: 'coat', accent: '#f2c84a', badge: true, bindi: true }),
  salesgirl: L('Phone shop seller', { skin: '#c28d60', hair: '#33221a', hairStyle: 'long', top: '#5a3f9c', bottom: '#33363f', outfit: 'tee', accent: '#f2c230', badge: true }),
  recovery: L('Gym trainer', { skin: '#96613c', hair: '#1a1414', hairStyle: 'bald', top: '#26262e', bottom: '#3a3a44', outfit: 'tee', accent: '#8d2f3a', beard: true }),
  agent: L('Man in a hurry', { skin: '#b57b4f', hair: '#1a1414', hairStyle: 'side', top: '#8d6a3a', bottom: '#4a3a2c', outfit: 'coat', accent: '#2f8f7a', bag: 'sling', moustache: true }),
  callagent: L('Caller at a desk', { skin: '#a86f45', hair: '#241814', hairStyle: 'curly', top: '#c9a24a', bottom: '#33415c', outfit: 'shirt', phones: true }),
  teacher: L('Coaching teacher', { skin: '#8f5c3a', hair: '#2a2020', hairStyle: 'side', top: '#d9e4ee', bottom: '#4a4458', outfit: 'shirt', accent: '#d9752a', glasses: true, beard: true }),
  doctor: L('Doctor', { skin: '#b57b4f', hair: '#2a1d1b', hairStyle: 'pony', top: '#4d8fa8', bottom: '#33415c', outfit: 'lab', accent: '#33363f', glasses: true }),
  nurse: L('Nurse', { skin: '#7d4e30', hair: '#1c1412', hairStyle: 'bun', top: '#8fd0c0', bottom: '#8fd0c0', outfit: 'lab', accent: '#2f8f7a', mask: true }),
  postman: L('Postman', { skin: '#96613c', hair: '#4a4044', hairStyle: 'cap', top: '#b98a4a', bottom: '#8a6a3a', outfit: 'uniform', accent: '#c4302a', bag: 'sling' }),
  builder: L('Building worker', { skin: '#7d4e30', hair: '#2a2020', hairStyle: 'helmet', top: '#4d7a8f', bottom: '#4a4038', outfit: 'vest', accent: '#f2c230', moustache: true }),
  engineer: L('Site engineer', { skin: '#a86f45', hair: '#241814', hairStyle: 'helmet', top: '#f4efe2', bottom: '#33415c', outfit: 'vest', accent: '#fbfaf4', glasses: true }),
  sweeper: L('Street cleaner', { skin: '#7d4e30', hair: '#2a1d1b', hairStyle: 'scarf', top: '#c4583a', bottom: '#c4583a', outfit: 'vest', accent: '#f0c04a' }),
  vendor: L('Street seller', { skin: '#8a5636', hair: '#3a3030', hairStyle: 'short', top: '#6aa86a', bottom: '#d9c49a', outfit: 'lungi', accent: '#3f7fa6', moustache: true }),
  fisher: L('Fisherwoman', { skin: '#7d4e30', hair: '#2a1d1b', hairStyle: 'bun', top: '#2f8f7a', bottom: '#2f8f7a', outfit: 'saree', accent: '#e2521a', bindi: true }),
  trucker: L('Truck driver', { skin: '#a5744c', hair: '#3a3030', hairStyle: 'turban', top: '#5a7a9c', bottom: '#4a4038', outfit: 'lungi', accent: '#e2703a', beard: true }),
  tollman: L('Toll collector', { skin: '#96613c', hair: '#241a18', hairStyle: 'short', top: '#8fb4d0', bottom: '#33363f', outfit: 'vest', accent: '#f2c230' }),
  soldier: L('Soldier going home', { skin: '#a86f45', hair: '#1f1716', hairStyle: 'cap', top: '#5f6b45', bottom: '#525e3c', outfit: 'uniform', accent: '#3f4a2c', bag: 'back' }),
  grandma: L('Grandmother on the train', { skin: '#96613c', hair: '#ece8e0', hairStyle: 'bun', top: '#f4efe2', bottom: '#f4efe2', outfit: 'saree', accent: '#8d4478', glasses: true, small: true }),
  student: L('College student', { skin: '#b57b4f', hair: '#1f1716', hairStyle: 'wavy', top: '#f2c230', bottom: '#3a4a68', outfit: 'tee', accent: '#26283a', bag: 'back', phones: true }),
  aunty: L('City aunty', { skin: '#c99a6c', hair: '#3a2a28', hairStyle: 'long', top: '#d9695a', bottom: '#fbf0dc', outfit: 'suit', accent: '#fbf0dc', bag: 'sling', glasses: true }),
  sardar: L('Shop owner', { skin: '#b57b4f', hair: '#4a4044', hairStyle: 'turban', top: '#e8e0d0', bottom: '#5a4a40', outfit: 'shirt', accent: '#8d2f4a', beard: true }),
  bride: L('Bride', { skin: '#b57b4f', hair: '#241814', hairStyle: 'scarf', top: '#c4283a', bottom: '#c4283a', outfit: 'saree', accent: '#d7263d', bindi: true }),
  groom: L('Groom', { skin: '#a86f45', hair: '#241814', hairStyle: 'turban', top: '#f3e2b8', bottom: '#f3e2b8', outfit: 'kurta', accent: '#c4283a' }),
  busker: L('Singer', { skin: '#96613c', hair: '#3a2a20', hairStyle: 'long', top: '#e2703a', bottom: '#8d5a34', outfit: 'kurta', accent: '#f2c230', beard: true }),
  child1: L('Little boy', { skin: '#a86f45', hair: '#241814', hairStyle: 'curly', top: '#d7263d', bottom: '#3a4a68', outfit: 'tee', accent: '#fff4ec', small: true }),
  child2: L('Little girl', { skin: '#8a5636', hair: '#1c1412', hairStyle: 'pony', top: '#e86a8a', bottom: '#e86a8a', outfit: 'suit', accent: '#f2c230', small: true }),
} satisfies Record<string, { name: string; look: Look }>;
export type MoreId = keyof typeof MORE_CAST;
/** The looks used for people who only pass by. */
export const CROWD: Look[] = (['coder', 'aunty', 'student', 'intern', 'sardar', 'roommate2', 'delivery', 'banker', 'vendor', 'groom', 'soldier', 'landlady', 'autodriver', 'roommate', 'agent', 'fisher'] as MoreId[]).map((k) => MORE_CAST[k].look);

export const CAST: Record<string, { name: string; look: Look }> = {
  clerk: { name: 'Sweet shop owner', look: { skin: '#b57b4f', hair: '#3a3436', hairStyle: 'side', top: '#dfe6ee', bottom: '#3a4152', outfit: 'shirt', glasses: true, moustache: true } },
  masterji: { name: 'Masterji', look: { skin: '#b07a50', hair: '#e8e4dc', hairStyle: 'bald', top: '#f7f1de', bottom: '#f7f1de', outfit: 'dhoti', accent: '#c4383a', glasses: true, moustache: true } },
  amma: { name: 'Amma', look: { skin: '#a86f45', hair: '#2a1d1b', hairStyle: 'bun', top: '#8d4478', bottom: '#8d4478', outfit: 'saree', accent: '#f3b61f', bindi: true } },
  baba: { name: 'Baba', look: { skin: '#96613c', hair: '#4a4044', hairStyle: 'short', top: '#7b8f6a', bottom: '#5b4a3e', outfit: 'shirt', moustache: true } },
  guddi: { name: 'Guddi', look: { skin: '#a86f45', hair: '#241814', hairStyle: 'braid', top: '#f4efe2', bottom: '#2f5a9c', outfit: 'suit', accent: '#2f5a9c', small: true } },
  imran: { name: 'Imran', look: { skin: '#c28d60', hair: '#1f1716', hairStyle: 'wavy', stubble: true, top: '#2f9e8f', bottom: '#33415c', outfit: 'shirt', accent: '#f3c23c' } },
  shanta: { name: 'Shanta ma’am', look: { skin: '#8f5c3a', hair: '#4a3f42', hairStyle: 'bun', top: '#2f6b4f', bottom: '#2f6b4f', outfit: 'saree', accent: '#e8c25a', glasses: true, bindi: true } },
  pillai: { name: 'Pillai uncle', look: { skin: '#7d4e30', hair: '#d8d2c8', hairStyle: 'bald', top: '#e8dcc0', bottom: '#f4efe2', outfit: 'dhoti', accent: '#a85a90', moustache: true } },
  rocky: { name: 'Rocky', look: { skin: '#c28d60', hair: '#1a1414', hairStyle: 'wavy', top: '#e2521a', bottom: '#2a2a36', outfit: 'shirt', accent: '#f3c23c', beard: true } },
  mehra: { name: 'Mehra uncle', look: { skin: '#c99a6c', hair: '#5a4c48', hairStyle: 'side', top: '#b98a3e', bottom: '#5a4434', outfit: 'kurta', accent: '#7a2f3a', moustache: true } },
  stranger: { name: 'Night walker', look: { skin: '#a5744c', hair: '#2b2224', hairStyle: 'cap', top: '#6b7280', bottom: '#3a3a44', outfit: 'shirt', accent: '#40495a' } },
  shop: { name: 'Shopkeeper', look: { skin: '#a86f45', hair: '#3a2e2c', hairStyle: 'short', top: '#c4383a', bottom: '#5a4a40', outfit: 'kurta', accent: '#f3c23c', moustache: true } },
  chai: { name: 'Chai bhaiya', look: { skin: '#8a5636', hair: '#241a18', hairStyle: 'short', top: '#d8b25a', bottom: '#4a5a6a', outfit: 'shirt', beard: true } },
  girl: { name: 'Schoolgirl', look: { skin: '#b57b4f', hair: '#1f1614', hairStyle: 'braid', top: '#dbe8f4', bottom: '#8d3040', outfit: 'suit', accent: '#8d3040', small: true } },
  cyber: { name: 'Pet shop owner', look: { skin: '#b57b4f', hair: '#2a2020', hairStyle: 'side', top: '#5f8f4a', bottom: '#3a4152', outfit: 'shirt', glasses: true } },
  desk: { name: 'Hospital desk', look: { skin: '#a86f45', hair: '#2a1d1b', hairStyle: 'bun', top: '#dff0ea', bottom: '#dff0ea', outfit: 'suit', accent: '#69a88f' } },
  man1: { name: 'Morning walker', look: { skin: '#96613c', hair: '#2a2020', hairStyle: 'short', top: '#4a78a8', bottom: '#4a4038', outfit: 'shirt', moustache: true } },
  woman1: { name: 'Neighbour', look: { skin: '#b57b4f', hair: '#2a1d1b', hairStyle: 'bun', top: '#c4485a', bottom: '#c4485a', outfit: 'saree', accent: '#f4e9cf', bindi: true } },
  farmer: { name: 'Farmer', look: { skin: '#7d4e30', hair: '#3a3030', hairStyle: 'cap', top: '#f0e8d4', bottom: '#f0e8d4', outfit: 'dhoti', accent: '#d9695a', moustache: true } },
  boy: { name: 'Boy with a kite', look: { skin: '#a86f45', hair: '#241814', hairStyle: 'short', top: '#7fae5a', bottom: '#4a4458', outfit: 'shirt', small: true } },
  cond: { name: 'Bus conductor', look: { skin: '#96613c', hair: '#2a2020', hairStyle: 'cap', top: '#b9a26a', bottom: '#8a7648', outfit: 'shirt', accent: '#7a6236', moustache: true } },
  dhanraj: { name: 'Dhanraj', look: { skin: '#c08a5c', hair: '#17131c', hairStyle: 'slick', iris: '#c49a1c', top: '#4a1638', bottom: '#2a1024', outfit: 'coat', accent: '#e8b52a', moustache: true } },
  ...MORE_CAST,
  /* The funny ones. All of them are made up. */
  golu: { name: 'Golu', look: { skin: '#fbf3e2', hair: '#3a3346', hairStyle: 'bald', top: '#d9482f', bottom: '#3f8f5a', outfit: 'lungi', beast: 'panda' } },
  tikona: { name: 'Tikona', look: { skin: '#e2a13c', hair: '#b8702a', hairStyle: 'bald', top: '#e2a13c', bottom: '#2f8a78', outfit: 'tee', beast: 'samosa', small: true } },
  pappu: { name: 'Pappu Punchline', look: { skin: '#a5744c', hair: '#2a1d2a', hairStyle: 'cap', top: '#6a4ab0', bottom: '#d9c49a', outfit: 'tee', accent: '#f2b21c', moustache: true } },
  jaggu: { name: 'Jhakaas Jaggu', look: { skin: '#96613c', hair: '#1f9e98', hairStyle: 'spiky', top: '#c9d2de', bottom: '#d9488f', outfit: 'coat', accent: '#d9488f', stars: '#ff7ab8' } },
};

/** Special customers. They turn up in the line like anybody else, and say one of these. */
export const GUESTS: { name: string; look: Look; says: string[]; bye: string }[] = [
  { name: 'Pappu Punchline', look: CAST.pappu.look, says: ['Bhai, teri chai toh crazy hai! Crazy!', 'Crazy, crazy, crazy. One more crazy.', 'I tell jokes for money. So… discount?'], bye: 'CRAZY!' },
  { name: 'Jhakaas Jaggu', look: CAST.jaggu.look, says: ['Swag is free. The chai, I will pay for.', 'Pour it higher. HIGHER. The moon is watching.', 'I don’t drink chai. Chai drinks me.'], bye: 'JHAKAAS!' },
  { name: 'Golu', look: CAST.golu.look, says: ['(He blinks. Slowly.)', '(He has been in this line since winter.)', '(He points at the sugar. All of it.)'], bye: '(blink)' },
  { name: 'Tikona', look: CAST.tikona.look, says: ['If anyone asks, I am a momo.', 'No snacks for me. They are family.', 'Is that chutney? HIDE ME.'], bye: 'Not a samosa!' },
  { name: 'Reel Rani', look: { skin: '#c28d60', hair: '#4a1f3a', hairStyle: 'pony', top: '#ff7ab8', bottom: '#33415c', outfit: 'tee', accent: '#ffe07a', phones: true }, says: ['Wait! Pour it again. My camera was off.', 'Smile! You are chai number 47 today.', 'Say hi to my nine followers!'], bye: 'Going viral!' },
  { name: 'Gym bhaiya', look: { skin: '#8a5636', hair: '#1a1414', hairStyle: 'short', top: '#d7f04a', bottom: '#26283a', outfit: 'tee', accent: '#26283a', beard: true }, says: ['Bro, how much protein in this chai?', 'No sugar. Fine, sugar. It is leg day.', 'I can lift this whole tapri. Want to see?'], bye: 'GAINS!' },
  { name: 'Topper', look: { skin: '#b57b4f', hair: '#241814', hairStyle: 'side', top: '#dfe6ee', bottom: '#33415c', outfit: 'shirt', glasses: true, badge: true, accent: '#c4302a' }, says: ['I came first. In this line also.', '99.8 out of 100. Mummy asked about the 0.2.', 'Yes, I am the boy your parents talk about.'], bye: 'Full marks' },
  { name: 'Startup bhaiya', look: { skin: '#a86f45', hair: '#241a18', hairStyle: 'wavy', top: '#26283a', bottom: '#3a4a68', outfit: 'tee', accent: '#4ac4e8', beard: true, bag: 'back' }, says: ['What if this chai… was an app?', 'We are losing crores. Very exciting.', 'I can’t pay. I can give you 2% of my company.'], bye: 'Let’s sync!' },
  { name: 'Forward uncle', look: { skin: '#a86f45', hair: '#d8d2c8', hairStyle: 'side', top: '#7fae8a', bottom: '#5a4a40', outfit: 'shirt', glasses: true, moustache: true }, says: ['Good morning! Did you see my rose picture?', 'Scientists don’t want you to know about ginger.', 'Share this chai with ten people for good luck.'], bye: 'Forwarded!' },
  { name: 'Free-wala friend', look: { skin: '#8a5636', hair: '#1f1716', hairStyle: 'curly', top: '#e2703a', bottom: '#4a4458', outfit: 'shirt', neck: '#3f7fa6' }, says: ['We went to school together! Different schools.', 'Write it in my account. Which account? Ha ha.', 'I forgot my wallet. In 2019.'], bye: 'Next time free?' },
];

/** Who stands where: room (0 = outside), x, y, facing. */
export const POSTS: Record<string, [number, number, number, 'down' | 'up' | 'left' | 'right']> = {
  amma: [6, 3, 2, 'down'], guddi: [6, 6, 5, 'down'], baba: [0, 6, 25, 'down'], masterji: [0, 16, 19, 'down'], rocky: [0, 31, 14, 'down'], cyber: [0, 14, 14, 'down'], clerk: [0, 6, 14, 'down'], jaggu: [0, 27, 16, 'down'], pappu: [0, 20, 18, 'down'],
  shop: [0, 21, 14, 'down'], girl: [0, 18, 8, 'down'], cond: [0, 15, 26, 'down'], farmer: [0, 9, 15, 'right'], woman1: [0, 34, 15, 'right'], imran: [1, 4, 3, 'down'], shanta: [8, 7, 3, 'down'], pillai: [9, 3, 3, 'down'], desk: [12, 4, 3, 'down'],
};
export const CHAT: Record<string, string[]> = {
  amma: ['Narendra, did you eat? Don’t say yes so fast.', 'You smell of ginger and petrol. Sit, beta.', 'The neighbours asked what you do. I said: everything.'],
  guddi: ['Can I ride it? Can I? Now?', 'I told my whole class you are famous.', 'If we get a goat I will name it Badshah.'],
  masterji: ['Sit, Narendra. The tree has time, and so do I.', 'In my day chai was four annas, and worse.', 'I have seen that goat open a gate.'],
  girl: ['My record is forty-one skips.', 'Your chai is too hot. I like it.'], cond: ['Bus leaves in five minutes. It has been leaving since morning.'], farmer: ['Rain tonight. My knee says so.', 'That is not my goat. Today.'],
  woman1: ['Two glasses, and run!', 'My son could run like you. He bought a sofa.'], imran: ['Naren bro. New shoes? Bro.', 'One day we will have a jeep. You drive, I shout.'], shanta: ['The whole office stops when your tray comes in.'],
  dhanraj: ['Smile. You are in my town.', 'I can smell your chai from my car. I closed the window.', 'You will be back in one room soon. I kept it dirty for you.'],
  jaggu: ['Look at my hair. Now look at yours. I am sorry.', 'I once poured chai from a second floor. The cup was on the first.', 'My glasses are stars because I am one. Simple.'],
  pappu: ['Why did the biscuit cry? It fell in love with chai, and then it fell in. …Crazy!', 'My last show was sold out. My father bought both tickets.', 'I asked for a sign from above. A pigeon answered.', 'Bhai, crazy town. Crazy goat. Crazy rent!'],
  golu: ['(He looks at you. He looks at his bamboo. He sighs.)', '(He was not hiding. You were just not looking.)', '(He offers you a stick of bamboo. It is the best one.)', '(He is asleep. With his eyes open.)', '(He raises his glass. You have known each other for a thousand years.)'],
  tikona: ['OK OK you win! Take my savings!', 'I am NOT a snack! I have a career!', 'Tell the chutney… I loved her.', 'Please. I have two small pakoras at home.'],
  pillai: ['Coffee is better. But pour, pour.'], desk: ['Everyone here gets better after your chai. Mostly.'],
};
