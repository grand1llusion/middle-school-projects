/* ---------- TOPIC E · SCIENCE · ENERGY AND TRANSFORMATIONS (Week 7: Types of Energy, starters Tue/Wed/Thu) ---------- */
const UNITS_E = { w:'Kinetic & Potential', x:'Forms & Facts', d:'Changes & Graphs' };
const SKILLS_E = [
  [101,'w','Kinetic or Potential','🎢'],
  [102,'x','Name That Form','💡'],
  [103,'x','Energy Facts','🧠'],
  [104,'d','Energy Changes','🔄'],
  [105,'d','Read the Graph','📈']
].map(([id,u,n,e]) => ({id,u,n,e}));
addSkills(SKILLS_E);

/* the forms from the Types of Energy slides. k: K = kinetic (moving), P = potential (stored), null = the slides do not say */
const FORMS = {
  mechanical:{n:'Mechanical', e:'⚽', k:'K', def:'Energy of large-scale motion. Basically, energy in motion.', ex:['a kicked soccer ball','a shot basketball'], src:'Anything big that moves.'},
  sound:{n:'Sound', e:'🔊', k:'K', def:'Energy that sound carries. It cannot travel through a vacuum.', ex:['a plucked guitar string','yelling'], src:'Vibrations in air, water or solids.'},
  thermal:{n:'Thermal (heat)', e:'🔥', k:'K', def:'Energy of moving particles. Particles move faster as the temperature goes up.', ex:['hot cocoa','a warm oven'], src:'The Sun, burning materials and electricity.'},
  electrical:{n:'Electrical', e:'⚡', k:'K', def:'Energy of charge flowing in an electrical circuit.', ex:['current in a lamp cord','lightning'], src:'Batteries, solar energy, fuels and power stations.'},
  radiant:{n:'Radiant (light)', e:'☀️', k:'K', def:'Energy carried by electromagnetic waves, like light. Also called solar energy.', ex:['sunlight','a flashlight beam'], src:'The Sun. Most energy we use on Earth was once solar energy.'},
  nuclear:{n:'Nuclear', e:'☢️', k:'P', def:'Energy stored in the nucleus of an atom. It is released when atoms are broken apart or combined.', ex:['the Sun’s core','a nuclear power plant'], src:'The Sun and nuclear reactions.'},
  chemical:{n:'Chemical', e:'🔋', k:'P', def:'Energy stored in particles of matter. It is released when the particles are broken apart to make new substances.', ex:['a battery','sugar and food'], src:'Batteries, sugar and food.'},
  elastic:{n:'Elastic', e:'🪀', k:'P', def:'Energy stored in objects that are stretched or compressed. More stretch or squeeze means more energy.', ex:['a stretched rubber band','a compressed spring'], src:'Rubber bands, springs and bows.'},
  gravitational:{n:'Gravitational', e:'⛰️', k:'P', def:'Energy of an object because of its distance from Earth. It depends on mass and height.', ex:['a book on a high shelf','a boulder on a cliff'], src:'Anything high above the ground.'},
  wind:{n:'Wind', e:'🌬️', k:'K', def:'Moving air that can turn turbines. Renewable, clean energy.', ex:['a breeze turning a turbine'], src:'Moving air.'},
  magnetic:{n:'Magnetic', e:'🧲', k:null, def:'Energy that causes a push or a pull.', ex:['two magnets pushing apart'], src:'Magnets.'}
};
const FORM_ORDER = ['mechanical','thermal','chemical','electrical','radiant','nuclear','sound','elastic','gravitational'];
const fN = k => FORMS[k].n;

/* scenes for "name that form". Each form has several, and a scene shows only that form. */
const SCENES = {
  mechanical:['A soccer ball rolling across the field','A basketball flying toward the hoop','A skateboarder rolling along a flat sidewalk','A spinning bicycle wheel'],
  sound:['A plucked guitar string','A friend yelling across the gym','A drum being hit','A bell ringing'],
  thermal:['The warmth of a cup of hot cocoa','A hot pan on the stove','Water particles speeding up as the water heats','A warm oven'],
  electrical:['Current flowing through a lamp cord','Charge flowing around a circuit','A bolt of lightning','Electricity moving through a power line'],
  radiant:['Light traveling from the Sun to Earth','A flashlight beam crossing a dark room','Sunlight shining through a window','Starlight reaching Earth'],
  nuclear:['Energy stored inside an atom’s nucleus','A nuclear power plant splitting atoms','The Sun combining atoms in its core'],
  chemical:['A fully charged battery sitting in a drawer','A candy bar','The sugar stored in a plant','Gasoline in a car’s tank'],
  elastic:['A stretched rubber band held still','A compressed spring','A drawn bow before the arrow is released','A bent diving board'],
  gravitational:['A book on the top shelf','A boulder at the edge of a cliff','A skier waiting at the top of the hill','A diver standing on the high platform']
};
/* kinetic or potential scenes: [text, reason] */
const KP_K = [
  ['A soccer ball rolling across the field','It is moving.'],['A runner sprinting down the track','It is moving.'],['A river flowing downstream','Moving water has energy of motion.'],
  ['A spinning fan blade','It is moving.'],['A raindrop falling from a cloud','It is moving.'],['A cyclist racing down a flat road','It is moving.'],['Wind blowing a flag','Moving air has energy of motion.'],['A car driving on the highway','It is moving.']
];
const KP_P = [
  ['A stretched rubber band held still','It is not moving, but stretched. That is stored energy.'],['A compressed spring','It is squeezed and ready to push back. That is stored energy.'],
  ['A boulder resting at the edge of a cliff','It is not moving, but its height stores energy.'],['A fresh battery in a drawer','It stores chemical energy. Nothing is moving.'],
  ['A skier waiting at the top of the hill','It is not moving yet. Its height stores energy.'],['A candy bar','Sugar stores chemical energy until it is used.'],['A drawn bow before the arrow flies','The bent bow stores elastic energy.'],['A book on the top shelf','It is not moving. Its height stores energy.']
];

/* energy changes. from and to are the starting and ending forms; mid is an energy form it passes through. */
const CONV = [
  {id:'apple', pic:'🍎 → 🚴', what:'A cyclist eats an apple, then pedals', from:'chemical', to:'mechanical', why:'The apple stores chemical energy. Your muscles change it into the motion of pedaling (mechanical energy).'},
  {id:'flash', pic:'🔋 → 🔦', what:'A battery lights a flashlight', from:'chemical', mid:'electrical', to:'radiant', why:'The battery’s chemical energy becomes electrical energy in the wires, then radiant (light) energy in the bulb.'},
  {id:'lamp', pic:'🔌 → 💡', what:'A lamp plugged into the wall', from:'electrical', to:'radiant', why:'Electrical energy flows into the bulb and comes out as radiant (light) energy. Some also becomes heat.'},
  {id:'car', pic:'⛽ → 🚗', what:'Gasoline powers a car', from:'chemical', to:'mechanical', why:'Gasoline stores chemical energy. The engine changes it into the motion of the car (mechanical energy).'},
  {id:'plant', pic:'☀️ → 🌱', what:'A plant growing in sunlight', from:'radiant', to:'chemical', why:'Plants use photosynthesis to change light (radiant energy) into the chemical energy stored in sugars.'},
  {id:'toaster', pic:'🔌 → 🍞', what:'A toaster making toast', from:'electrical', to:'thermal', why:'Electrical energy flows through the coils and becomes thermal (heat) energy.'},
  {id:'solar', pic:'☀️ → 🔆', what:'A solar panel making electricity', from:'radiant', to:'electrical', why:'Solar panels change radiant energy from the Sun into electrical energy.'},
  {id:'speaker', pic:'🔌 → 🔊', what:'A speaker playing music', from:'electrical', to:'sound', why:'Electrical energy makes the speaker vibrate, and the vibrations are sound energy.'},
  {id:'dam', pic:'🌊 → ⚡', what:'Water falling through a hydroelectric dam', from:'gravitational', mid:'mechanical', to:'electrical', why:'High water has gravitational energy. Falling water spins a turbine (mechanical), and the generator makes electrical energy.'},
  {id:'bow', pic:'🏹', what:'A drawn bow shoots an arrow', from:'elastic', to:'mechanical', why:'The bent bow stores elastic energy. Letting go turns it into the arrow’s motion.'},
  {id:'hands', pic:'🙌', what:'Rubbing your hands together to get warm', from:'mechanical', to:'thermal', why:'The motion of your hands (mechanical) turns into thermal energy.'},
  {id:'coaster', pic:'🎢', what:'A roller coaster rolling down its first drop', from:'gravitational', to:'mechanical', why:'The cart at the top has gravitational energy. Rolling down turns it into motion (mechanical energy).'},
  {id:'fan', pic:'🔌 → 🌀', what:'An electric fan', from:'electrical', to:'mechanical', why:'Electrical energy runs the motor, which spins the blades (mechanical energy).'},
  {id:'reactor', pic:'☢️ → ⚡', what:'A nuclear power plant', from:'nuclear', mid:'thermal', to:'electrical', why:'Splitting atoms releases nuclear energy as heat. Heat makes steam that spins turbines to make electrical energy.'},
  {id:'wood', pic:'🪵 → 🔥', what:'Wood burning in a fireplace', from:'chemical', to:'thermal', why:'Wood stores chemical energy. Burning breaks the particles apart and releases thermal energy.'},
  {id:'toy', pic:'🧸', what:'A wind-up toy rolling across the floor', from:'elastic', to:'mechanical', why:'Winding squeezes a spring (elastic energy). It unwinds and moves the toy (mechanical energy).'}
];
const convById = id => CONV.find(c => c.id === id);
const pairTxt = c => `${fN(c.from)} → ${fN(c.to)}`;

/* facts: [prompt, right, [wrongs], why] */
const FACTS = [
  ['Energy is the ability to…', 'do work or cause change', ['stay perfectly still','make things heavier','avoid change'], 'Energy is the ability to do work or cause change.'],
  ['Energy is measured in a unit called the…', 'Joule (J)', ['Newton (N)','meter (m)','gram (g)'], 'The unit of energy is the Joule (J).'],
  ['Stored energy that is not moving is called…', 'potential energy', ['kinetic energy','sound energy','thermal energy'], 'Potential energy is stored energy. It is not moving.'],
  ['Moving energy is called…', 'kinetic energy', ['potential energy','nuclear energy','chemical energy'], 'Kinetic energy is the energy of motion.'],
  ['Potential energy increases when an object’s…', 'height or position goes up', ['speed goes up','color changes','name changes'], 'Higher position means more stored energy.'],
  ['Kinetic energy increases as an object’s…', 'motion increases', ['height increases','mass disappears','temperature drops'], 'The faster something moves, the more kinetic energy it has.'],
  ['Which form of energy cannot travel through a vacuum (empty space)?', 'Sound', ['Radiant (light)','Solar','Nuclear'], 'Sound needs matter to vibrate. Light does not, which is how sunlight crosses space.'],
  ['When the temperature of a substance goes up, its particles…', 'move faster', ['move slower','stop moving','disappear'], 'Thermal energy is the motion of particles. Hotter means faster.'],
  ['Most of the energy we use on Earth first came from…', 'the Sun', ['the Moon','the wind','the oceans'], 'Most of our energy was originally solar energy.'],
  ['Plants use photosynthesis to store the Sun’s energy as…', 'chemical energy in sugars', ['sound energy','nuclear energy','thermal energy only'], 'Plants change light into chemical energy stored in sugars.'],
  ['Nuclear energy is released when atoms are…', 'broken apart or combined', ['stretched','rubbed together','heated in a pan'], 'Nuclear energy is stored in the nucleus. It is released when atoms split or combine.'],
  ['Chemical energy is released when particles are…', 'broken apart to make new substances', ['stretched','moved higher','painted'], 'Chemical energy is stored in particles of matter and released as they form new substances.'],
  ['The more you stretch or compress an elastic object, the…', 'more energy is stored in it', ['less energy is stored in it','faster it cools','heavier it gets'], 'More stretch or squeeze means more elastic energy.'],
  ['Gravitational energy depends on an object’s…', 'mass and its distance from Earth', ['color and shape','age and name','speed only'], 'Gravitational energy is set by mass and height above the ground.'],
  ['Which statement about wind energy is correct?', 'It is a renewable, clean energy that turns turbines', ['It can never be used to make electricity','It is made by burning fuel','It only works in a vacuum'], 'Wind turns turbines, which makes electricity. It is renewable and clean.'],
  ['Mechanical energy is basically…', 'energy in motion', ['energy in the nucleus','energy in food','energy in a battery'], 'Mechanical energy is the energy of large-scale motion.'],
  ['Which is a source of electrical energy?', 'A power station', ['A rock','A closed book','A frozen pond'], 'Power stations, batteries and solar cells can all make electrical energy.'],
  ['Energy cannot be created or destroyed. It can only…', 'change from one form to another', ['disappear when used','be made from nothing','stay in one form forever'], 'This is the law of conservation of energy. Energy changes form, but the total stays the same.'],
  ['Thermal energy can be…', 'moved from one object to another', ['made only by the Moon','heard but never felt','stored only in atoms'], 'Heat moves from warmer objects to cooler ones.'],
  ['Electrical energy is the energy of…', 'charge flowing in a circuit', ['atoms splitting','a stretched spring','a high shelf'], 'Electrical energy is charge flowing in a circuit.']
];
/* true or false statements: [text, true?, why] */
const TFS = [
  ['Potential energy is stored energy.', true, 'Potential means stored.'],
  ['A moving object has kinetic energy.', true, 'Kinetic energy is the energy of motion.'],
  ['Sound can travel through a vacuum.', false, 'Sound needs matter to vibrate. It cannot cross empty space.'],
  ['Particles move faster as the temperature goes up.', true, 'That is what thermal energy is.'],
  ['Nuclear energy is stored in the nucleus of an atom.', true, 'It is released when atoms split or combine.'],
  ['A stretched rubber band has kinetic energy while it is held still.', false, 'It is not moving. It stores elastic (potential) energy.'],
  ['Energy is measured in Joules.', true, 'The Joule (J) is the unit of energy.'],
  ['The higher a book sits on a shelf, the more gravitational energy it has.', true, 'More height means more stored energy.'],
  ['Wind energy is a renewable energy.', true, 'Wind keeps blowing, so it does not run out.'],
  ['Chemical energy is stored in food and batteries.', true, 'Food, sugar and batteries store chemical energy.'],
  ['Light needs air to travel from the Sun to Earth.', false, 'Light crosses the vacuum of space. Sound cannot.'],
  ['Energy can be created from nothing.', false, 'Energy only changes form. The total stays the same.'],
  ['A compressed spring has potential energy.', true, 'Squeezed objects store elastic energy.'],
  ['Thermal energy cannot move from one object to another.', false, 'Heat moves from warmer objects to cooler ones.']
];

const LAB_E = {
  h1:'Flock Quest', kick:'<b>Adv Science</b> · Week 7 · Energy',
  learn:{title:'5 skills for energy', sub:'Open one, play with it, then practice 5.', emoji:'⚡'},
  guide:{title:'Week 7 starters and notes', sub:'The Tue, Wed and Thu science starters plus the Types of Energy notes.', emoji:'📋'},
  boss:{name:'Professor Billy Bunsen', art:null, blurb:'', btn:'', foot:'', win:'', hurt:'', lose:''},
  matchSkill:103, stepSkill:104,
  keypad:'Type the number. Use . for a decimal point.'
};
const READY_E = [
  'I can say that energy is the ability to do work or cause change, and it is measured in Joules.',
  'I can tell potential (stored) energy from kinetic (moving) energy.',
  'I know higher means more potential energy, and faster means more kinetic energy.',
  'I can name the forms: mechanical, sound, thermal, electrical, radiant, nuclear, chemical, elastic, gravitational and wind.',
  'I know which forms are kinetic and which are potential.',
  'I can say what changes into what: battery to flashlight, plant in sunlight, toaster, car.',
  'I know energy is never created or destroyed. It changes form.',
  'I can read a graph and use two data points as evidence for a claim.',
  'Booklet: cover page with title, picture and my first and last name (3 pts)',
  'Booklet: potential and kinetic energy, a definition and picture for each (8 pts)',
  'Booklet: mechanical, thermal, chemical, electrical, radiant and nuclear, each with a definition and picture (4 pts each)',
  'Booklet: neat writing and easy-to-understand pictures (neatness counts)'
];
const SHORT_E = {
  'Energy':'The ability to do work or cause change', 'Joule':'The unit used to measure energy', 'Potential energy':'Stored energy. It is not moving.',
  'Kinetic energy':'Energy of motion', 'Mechanical energy':'Energy of large-scale motion', 'Thermal energy':'Energy of moving particles (heat)',
  'Chemical energy':'Energy stored in particles of matter', 'Electrical energy':'Energy of charge flowing in a circuit', 'Radiant energy':'Light energy carried by electromagnetic waves',
  'Nuclear energy':'Energy stored in the nucleus of an atom', 'Elastic energy':'Energy stored in stretched or squeezed objects', 'Gravitational energy':'Energy from an object’s height above Earth'
};
const STEPS_E = [
  ['The Sun gives off radiant energy','Light reaches Earth.'],
  ['A plant stores it as chemical energy','Photosynthesis makes sugars.'],
  ['You eat the plant food','Chemical energy goes into your body.'],
  ['Your muscles use the chemical energy','They change it into motion.'],
  ['You pedal, mechanical energy','The bike rolls.'],
  ['Some energy leaves as thermal energy','Your body and the brakes get warm.']
];
const CARDS_E = [
  [101,'Potential energy','<b>Stored</b> energy. Not moving. Higher up means more.'],
  [101,'Kinetic energy','<b>Moving</b> energy. The faster it moves, the more it has.'],
  [101,'A boulder at the top of a cliff','<b>Potential.</b> It is not moving, but its height stores energy.'],
  [101,'A cart rolling down a hill','Potential energy → <b>kinetic</b>. It speeds up as it drops.'],
  [101,'Where is a roller coaster fastest?','At the <b>lowest</b> point. Most kinetic, least potential.'],
  [102,'Mechanical energy','Energy of large-scale <b>motion</b>. A kicked soccer ball.'],
  [102,'Thermal energy','Energy of moving <b>particles</b>. Hotter = faster particles.'],
  [102,'Chemical energy','Stored in particles of matter. <b>Batteries, sugar, food.</b>'],
  [102,'Electrical energy','Charge <b>flowing</b> in a circuit.'],
  [102,'Radiant energy','<b>Light</b> carried by electromagnetic waves. Also called solar energy.'],
  [102,'Nuclear energy','Stored in the <b>nucleus</b> of an atom. Released when atoms split or combine.'],
  [103,'The unit of energy','The <b>Joule (J)</b>.'],
  [103,'Which form cannot cross a vacuum?','<b>Sound.</b> It needs matter to vibrate. Light can cross space.'],
  [103,'Where did most of Earth’s energy come from?','The <b>Sun</b>.'],
  [103,'Elastic energy','Stored in stretched or compressed objects. More stretch, more energy.'],
  [103,'Gravitational energy depends on…','<b>Mass</b> and <b>height</b> above Earth.'],
  [104,'Battery → flashlight','Chemical → electrical → <b>radiant</b> (light).'],
  [104,'Plant in sunlight','Radiant → <b>chemical</b> (photosynthesis).'],
  [104,'Toaster','Electrical → <b>thermal</b> (heat).'],
  [104,'Car engine','Chemical → <b>mechanical</b> (motion).'],
  [104,'The law of conservation of energy','Energy is never created or destroyed. It <b>changes form</b>.'],
  [105,'Using evidence from a graph','Point to <b>two data points</b> that back up your claim.'],
  [105,'“Most” of the bars','More than <b>half</b> of them.'],
  [105,'Falling object graph','PE goes <b>down</b>, KE goes <b>up</b>, and the total stays the same.']
];
