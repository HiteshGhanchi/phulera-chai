import type { Art } from '../ui/anime';

/** Every word of the story. Change a line here and it changes in the game. `who` is somebody from cast.ts, or 'you'. No `who` means the storyteller. */
export interface Frame { art: Art; text: string; who?: 'you' | 'dhanraj' | 'amma' | 'baba' | 'guddi' | 'pappu' | 'jaggu' }
export const STORY = {
  start: [
    { art: 'cafe', text: 'You are Narendra. You had the best café in the city, Do Cup. You built it from one stove and two cups.' },
    { art: 'partner', text: 'Then you took a partner. Dhanraj. Rich, kind, always smiling.' },
    { art: 'partner', who: 'dhanraj', text: 'Sign here, Narendra, my friend. It is only a formality.' },
    { art: 'paper', text: 'You were tired, and you trusted him. You signed.' },
    { art: 'split', who: 'dhanraj', text: 'Read the small print. The café. The house. The car. All mine!' },
    { art: 'rain', text: 'By night your whole life fitted into two bundles.' },
    { art: 'room', text: 'One rented room in Phulera. Even that room is his, and he wants his rent.' },
    { art: 'room', who: 'amma', text: 'There is one dinner left in the kitchen. After that, I don’t know.' },
    { art: 'dawn', text: 'You have ₹60, an old tapri, and the best chai anyone ever tasted.' },
    { art: 'dawn', who: 'you', text: 'I will take it all back. A shop. Then a company. Then his company. One cup at a time.' },
  ],
  taunt: [
    { art: 'taunt', who: 'dhanraj', text: 'Narendra? Is that you? Selling chai on the road? Stop the car, I want to look at this.' },
    { art: 'taunt', who: 'dhanraj', text: 'Tell me when you need a job. I have floors that need washing.' },
  ],
  duel: [
    { art: 'duel', who: 'dhanraj', text: 'My stall is next to yours now. Let us see who this town likes better.' },
    { art: 'duel', text: 'Make more than Dhanraj in your next turn. Win, and you take what he made. Lose, and he takes a third of yours.' },
  ],
  war: [
    { art: 'war', who: 'dhanraj', text: 'Three carts? In my town? No. No, no, no.' },
    { art: 'war', text: 'The rent goes up. And his men will come for your carts. Good workers can stop them.' },
  ],
  house: [{ art: 'house', who: 'guddi', text: 'OUR door! Our own door! Can I slam it?' }, { art: 'house', who: 'amma', text: 'No more rent. Nobody can tell us to leave now.' }],
  flat: [{ art: 'house', who: 'baba', text: 'Back in the city. I can see the sea from the bathroom.' }],
  villa: [{ art: 'house', who: 'amma', text: 'The whole top floor? Who will sweep all this?' }],
  /* The funny people. */
  crazy: [
    { art: 'comic', text: 'A bus stops. A man gets off with one bag, one microphone and no shame at all.' },
    { art: 'comic', who: 'pappu', text: 'One chai, bhai. I am a comedian, so half price and double sugar, please.' },
    { art: 'crazy', who: 'pappu', text: '…Wait. WAIT. Bhai, teri chai toh CRAZY hai! Crazy! CRAZY!' },
    { art: 'crazy', text: 'Pappu Punchline buys twenty cups and tells everybody he knows. He knows a lot of people. Most of them owe him money.' },
  ],
  swag: [
    { art: 'swag', who: 'jaggu', text: 'You pour like a tap, my friend. Watch Jhakaas Jaggu. Up. Up. UP!' },
    { art: 'swag', who: 'you', text: 'Half of that went on the goat.' },
    { art: 'swag', who: 'jaggu', text: 'The goat loved it. Pour with style, and people pay with style.' },
  ],
  roast: [
    { art: 'roast', who: 'pappu', text: 'Good evening! Is Dhanraj here? Front row! Sir, your café chai is so weak, the biscuit had to save it from drowning.' },
    { art: 'roast', who: 'dhanraj', text: 'Stop laughing! Who is laughing? You are ALL fired! …You don’t work for me? Then you are all HIRED, and THEN fired!' },
    { art: 'roast', text: 'The whole city saw it. Nobody wants a cup from Do Cup now, and the price of his company falls by a tenth.' },
  ],
  /* Every time you grow, he comes to laugh. Each time he laughs a little less. */
  shop: [
    { art: 'shop', who: 'you', text: 'Four walls. A door. A door that closes!' },
    { art: 'taunt', who: 'dhanraj', text: 'You bought a wall, Narendra? Congratulations. Now you can be poor indoors.' },
  ],
  bigcafe: [
    { art: 'bigcafe', text: 'Two floors. People wait in line just to sit down.' },
    { art: 'taunt', who: 'dhanraj', text: 'A café! How sweet. I have one too. Oh, wait. It was yours. HA HA HA!' },
    { art: 'nervous', who: 'dhanraj', text: 'Driver. That line outside. How many people is that? …Count again.' },
  ],
  company: [
    { art: 'tower', text: 'Narendra Chai Company. The name on the glass is yours, and so is the glass.' },
    { art: 'taunt', who: 'dhanraj', text: 'A company? You? You sold chai next to a goat! I will buy this place and park my car in it!' },
    { art: 'tower', who: 'you', text: 'Next, I am buying yours.' },
  ],
  close1: [{ art: 'taunt', who: 'dhanraj', text: 'I hear you are counting money at night. Count slowly, chai boy. My company costs more than your whole street.' }],
  close2: [{ art: 'nervous', who: 'dhanraj', text: 'You will never have enough. Never! Why is my bank asking me for YOUR phone number?' }],
  close3: [
    { art: 'nervous', who: 'dhanraj', text: 'Narendra, my friend! Partners again? Sign here. It is only a formal… no? What if I say please?' },
    { art: 'dawn', who: 'you', text: 'Almost there.' },
  ],
  end: [
    { art: 'showdown', who: 'you', text: 'I want to buy a company. Yours.' },
    { art: 'showdown', who: 'dhanraj', text: 'Narendra… where did you get this much money?' },
    { art: 'showdown', who: 'you', text: 'One cup at a time. Sign here. It is only a formality.' },
    { art: 'paper2', text: 'He was in a hurry, and he did not read the small print.' },
    { art: 'run', who: 'dhanraj', text: 'MY CAR! MY COAT! MY TROUSERS! Even the TROUSERS were in the company’s name!' },
    { art: 'run', text: 'He ran the whole length of the city in his banyan, crying. Nobody would lend him ten rupees.' },
    { art: 'run', who: 'guddi', text: 'Bhaiya, why is that uncle in his underwear?' },
    { art: 'home', text: 'And so Do Cup came home. Same awning, same two cups, one more reader of small print.' },
    { art: 'home', who: 'baba', text: 'So. Who is making the chai?' },
  ],
} satisfies Record<string, Frame[]>;
export type SceneId = keyof typeof STORY;
