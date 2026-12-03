/**
 * One script for the whole 404. Every scene reads from here, so the story stays consistent.
 * KLST read lost-person notices on the air. On 30.11.1975 the operator, Mr. Vale, was reading one for
 * a boy named Ansel when the station died at 17:17. The notice was never finished. Each scene recovers one line.
 */
export const BOY = 'Ansel';
export const OPERATOR = 'Mr. Vale';

export type NoticeId = 'who' | 'signal' | 'seen' | 'mother' | 'stay' | 'torch' | 'route' | 'plea' | 'air';
export const NOTICE: { id: NoticeId; text: string; from: string }[] = [
  { id: 'who', text: 'Attention, all listeners. A boy is lost in the fog. His name is Ansel. He is twelve years old.', from: 'the lost-requests board' },
  { id: 'signal', text: 'Ansel, when you reach the door of the house, knock three times and wait under the light.', from: 'behind a poster, 2026' },
  { id: 'seen', text: 'He was last seen at the bus shelter on Harrow Road, just after four, in the fog.', from: 'the voices of that night' },
  { id: 'mother', text: 'His mother is waiting at the front window. She has left the light on.', from: 'the operator, on the phone' },
  { id: 'stay', text: 'Ansel, if you can hear this: stay where there is light. Do not walk on.', from: 'the last record, 1975' },
  { id: 'torch', text: 'He is carrying a red torch.', from: 'camera 4, 2009' },
  { id: 'route', text: 'To bring him home: Harrow Road, left at the chemist, the third house.', from: 'the night log, 1992' },
  { id: 'plea', text: 'Ansel. If you can hear this, come home.', from: 'the corridor' },
  { id: 'air', text: 'This is KLST, on the air at seventeen seventeen.', from: 'the dark year, 2043' },
];
/** The finale: Ansel answers and asks the way. The right answers are written in the notice lines you recovered. */
export const WALK: { q: string; options: string[]; answer: number; ok: string; no: string }[] = [
  { q: 'Which way from the bus shelter?', options: ['Straight across the field', 'Harrow Road, left at the chemist', 'Right at the church'], answer: 1,
    ok: 'I see the chemist. The window is dark but the pavement is there.', no: 'There is only a wall here. I am going back to the shelter.' },
  { q: 'Which house?', options: ['The first house', 'The house with the green gate', 'The third house'], answer: 2,
    ok: 'The third. There is a light on in the window.', no: 'Nobody answers. I am going back to the corner.' },
  { q: 'He is at the door of the house. What should he do?', options: ['Go round the back', 'Knock three times and wait under the light', 'Call for his mother from the road'], answer: 1,
    ok: 'I knocked three times. The light is warm. Someone is coming down the hall.', no: 'I tried that. The door will not open. I am going back to the step.' },
];
export const noticeIndex = (id: NoticeId) => NOTICE.findIndex((n) => n.id === id);

/** The five voices from that night, in order. Their times and places are what the operator quizzes you on. */
export const VOICES = [
  { f: 33.3, time: '16:02', line: 'Weather for the thirtieth. Fog all night. Keep to the lit roads.', sound: 'musicbox' as const },
  { f: 51.7, time: '16:31', line: 'A mother is on the line. Her son Ansel, twelve, has not come home. She says she will leave the front-window light on.', sound: 'whispers' as const },
  { f: 70.5, time: '16:48', line: 'Ansel is on the line. He is at the bus shelter on Harrow Road. The fog is too thick to walk.', sound: 'numbers' as const },
  { f: 88.1, time: '17:16', line: 'I am going to read his notice on the air. If he is listening, he can walk to us by the light.', sound: 'tape' as const },
  { f: 101.4, time: '17:17', line: 'The transmitter is dying. I have not finished the notice. Whoever hears this: finish it.', sound: 'ominous' as const },
];

/** The operator's three questions: you can only answer them if you listened. */
export const QUIZ = [
  { q: 'What time did his mother call?', options: ['16:02', '16:31', '17:16'], answer: 1 },
  { q: 'Where did Ansel say he was?', options: ['At the station door', 'At the bus shelter on Harrow Road', 'At the chemist'], answer: 1 },
  { q: 'What was the weather that night?', options: ['Clear and cold', 'Heavy rain', 'Fog all night'], answer: 2 },
];

export const ONAIR_KEY = 'klst-onair';
export function readOnAir(): boolean { try { return localStorage.getItem(ONAIR_KEY) === '1'; } catch { return false; } }
export function writeOnAir() { try { localStorage.setItem(ONAIR_KEY, '1'); } catch { /* private window */ } }

/** The part that comes with each recovered line of the notice. */
export const ITEM_LINE = { antenna: 'who', valve: 'mother', grille: 'stay', knob: 'torch', crystal: 'air', eye: 'plea' } as const;

export const NOTICE_KEY = 'klst-notice';
export function writeNotice(ids: NoticeId[]) { try { localStorage.setItem(NOTICE_KEY, JSON.stringify(ids)); } catch { /* private window */ } }
export function readNotice(): NoticeId[] { try { return JSON.parse(localStorage.getItem(NOTICE_KEY) || '[]'); } catch { return []; } }

/**
 * The night desk (chapter 1). Eight lines light up in the order they rang. Five are the real voices of that night
 * (`voice` is an index into VOICES); three are other callers, and two of those are wrong about where he is.
 */
export type CallDef = { id: string; time: string; who: string; jack: number; voice: number | null; lines: string[]; gist: string; sound: 'whispers' | 'numbers' | 'tape' | 'ominous' | 'musicbox' | 'static2' };
export const CALLS: CallDef[] = [
  { id: 'weather', time: '16:02', who: 'Weather office', jack: 5, voice: 0, sound: 'musicbox', gist: 'Fog all night. Keep to the lit roads.',
    lines: ['This is the weather office, for the log.', 'Fog tonight, all night, thick on the low roads.', 'Tell listeners to keep to the lit roads.'] },
  { id: 'bus', time: '16:10', who: 'Bus driver, route 9', jack: 3, voice: null, sound: 'static2', gist: 'A boy at the Harrow Road shelter. Red torch.',
    lines: ['Number nine. I came down Harrow Road about ten past four.', 'There was a boy at the shelter, by the chemist corner. Small coat, red torch.', 'I could not stop, the fog was too thick. Somebody should fetch him.'] },
  { id: 'mother', time: '16:31', who: 'A mother', jack: 7, voice: 1, sound: 'whispers', gist: 'Ansel, 12, has not come home. Light left on.',
    lines: ['Is this the radio station? My son has not come home.', 'His name is Ansel. He is twelve. He went out after school.', 'I am leaving the front-window light on, so he can find the house.'] },
  { id: 'prank', time: '16:40', who: 'A caller, laughing', jack: 2, voice: null, sound: 'static2', gist: 'Says the church. Laughing.',
    lines: ['Heh. Lost boy, is it? I saw him at the church.', 'Or a ghost. Same thing, in this fog.', 'Cheers, radio.'] },
  { id: 'ansel', time: '16:48', who: 'A boy, on a pay phone', jack: 1, voice: 2, sound: 'numbers', gist: 'At the bus shelter on Harrow Road. Staying put.',
    lines: ['Hello? Is this the radio? I am at the bus shelter on Harrow Road.', 'The fog is so thick I cannot see the next lamp. I am going to stay here.', 'Please tell my mum I have my torch.'] },
  { id: 'pell', time: '16:55', who: 'Mrs Pell, Canal Row', jack: 8, voice: null, sound: 'static2', gist: 'Says the canal. "Could be a coat on a post."',
    lines: ['I think I saw a boy down by the canal. Or it might have been a coat on a post.', 'My eyes are not what they were. Do not quote me.'] },
  { id: 'vale1', time: '17:16', who: 'Mr. Vale, studio', jack: 4, voice: 3, sound: 'tape', gist: 'Will read the notice on the air.',
    lines: ['I am going to read his notice on the air.', 'If he is listening, he can walk to us by the light.'] },
  { id: 'vale2', time: '17:17', who: 'Mr. Vale, studio', jack: 6, voice: 4, sound: 'ominous', gist: 'The transmitter is dying. Notice unfinished.',
    lines: ['The transmitter is dying. I have not finished the notice.', 'Whoever hears this: finish it.'] },
];
/** Where Ansel really is, as the map names it. */
export const WHERE = 'shelter';


/**
 * The opening narration, shown on a first visit. Each scene is a caption over the fog, with the clock of that night.
 * It sets up the mystery (why did Ansel go missing, why did the radio die) and why it concerns the visitor, and gives no answer.
 */
export type IntroScene = { clock: string; text: (years: number) => string; ms: number; dead?: boolean; cut?: boolean };
export const INTRO: IntroScene[] = [
  { clock: '30.11.1975 \u00b7 16:48', ms: 4200, text: () => 'Fog on Harrow Road. A twelve-year-old boy called Ansel cannot see the next streetlamp.' },
  { clock: '30.11.1975 \u00b7 16:48', ms: 5000, text: () => 'He calls the one number he knows by heart: KLST, a local radio station. The night operator, Mr. Vale, tells him to wait where there is light.' },
  { clock: '30.11.1975 \u00b7 17:16', ms: 4200, text: () => 'At 17:16, Vale begins to read Ansel\u2019s notice on the air, so that anyone listening can help bring him home.' },
  { clock: '30.11.1975 \u00b7 17:17', ms: 4200, dead: true, cut: true, text: () => 'At 17:17 the transmitter dies, in the middle of a sentence. KLST has been silent ever since.' },
  { clock: '', ms: 4400, dead: true, text: () => 'Ansel was never found. No one ever learned why he left the shelter. No one ever learned why the radio died.' },
  { clock: '', ms: 2800, dead: true, text: () => 'Some say it was the same question.' },
  { clock: '', ms: 5800, dead: true, text: (y) => `That was ${y} years ago. But every address that does not exist still sends its request somewhere. They all end up at that desk, in the queue behind his notice.` },
  { clock: '', ms: 3600, dead: true, text: () => 'You have just sent one. Yours is next.' },
];
