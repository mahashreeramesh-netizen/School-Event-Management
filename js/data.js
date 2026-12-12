/* ==========================================================
   EventSchool - data.js
   Sample data that is loaded the first time the app opens.
   All dates are worked out from "today" so the demo always has
   past, running and upcoming events.
   Structure follows the task sheet (events, registrations,
   schedules, resources, volunteers, budget, gallery, users).
   ========================================================== */

const STATUSES = ['Planning', 'Open for Registration', 'In Progress', 'Completed', 'Cancelled'];
const PARTICIPANT_TYPES = ['Student', 'Teacher', 'Parent', 'Guest Speaker', 'Volunteer'];
const RESOURCE_TYPES = ['Venue', 'Equipment', 'Material', 'Transport', 'Food'];
const RESOURCE_STATUS = ['Requested', 'Reserved', 'In Use', 'Returned'];
const BUDGET_CATEGORIES = ['Decoration', 'Food & Refreshments', 'Prizes & Certificates', 'Sound & Lights', 'Printing', 'Transport', 'Materials', 'Sponsorship', 'Ticket / Entry Fee', 'School Fund', 'Miscellaneous'];
const ROLES = ['Admin', 'Coordinator', 'Volunteer'];

const SeedData = {
  async build(hash) {
    const T = todayStr();
    const d = n => addDays(T, n);
    const now = Date.now();
    const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();
    const rand = seeded('eventschool-demo');
    const pick = arr => arr[Math.floor(rand() * arr.length)];

    /* ---------- users (demo logins) ---------- */
    const users = [
      { id: 'u1', name: 'Lakshmi Narayanan', email: 'admin@eventschool.in', role: 'Admin', phone: '+91 98400 11223', title: 'Principal' },
      { id: 'u2', name: 'Kavya Raghavan', email: 'kavya@eventschool.in', role: 'Coordinator', phone: '+91 98410 22334', title: 'Cultural Coordinator' },
      { id: 'u3', name: 'Joseph Fernandes', email: 'joseph@eventschool.in', role: 'Coordinator', phone: '+91 98420 33445', title: 'Head of Physical Education' },
      { id: 'u4', name: 'Arun Kumar', email: 'arun@eventschool.in', role: 'Volunteer', phone: '+91 98430 44556', title: 'Class 11 - Student Council' },
      { id: 'u5', name: 'Sneha Iyer', email: 'sneha@eventschool.in', role: 'Volunteer', phone: '+91 98440 55667', title: 'Parent Volunteer' }
    ];
    const pw = { u1: 'admin123', u2: 'coord123', u3: 'coord123', u4: 'vol123', u5: 'vol123' };
    for (const u of users) {
      u.password = await hash(pw[u.id]);
      u.created_at = iso(60 * 24 * 90);
    }

    /* ---------- events ---------- */
    const ev = (id, o) => ({
      id, image: '', organizer_id: 'u2', end_date: '', created_at: iso(60 * 24 * 30), ...o
    });
    const events = [
      ev('e1', { title: 'Annual Science Fair 2026', category: 'Academic', date: d(6), start_time: '09:00', end_time: '16:00', venue: 'School Auditorium', status: 'Open for Registration', max_participants: 200, budget: 45000,
        description: 'Students from Class 6 to 12 showcase their science projects and working models. Judges from Anna University will pick the top three projects in junior and senior groups. Parents are welcome after 11 AM.' }),
      ev('e2', { title: 'Annual Sports Day', category: 'Sports', date: d(22), start_time: '08:00', end_time: '17:00', venue: 'School Ground', status: 'Open for Registration', max_participants: 500, budget: 80000, organizer_id: 'u3',
        description: 'Inter-house sports competitions - track events, relay, tug of war, kho-kho and the parents\' race. March past at 8 AM sharp, chief guest prize distribution at 4 PM.' }),
      ev('e3', { title: 'Christmas & New Year Carnival', category: 'Celebration', date: d(12), start_time: '10:00', end_time: '15:00', venue: 'Main Courtyard', status: 'Open for Registration', max_participants: 350, budget: 60000,
        description: 'Food stalls run by each class, games, a Santa corner for the primary kids and carol singing by the school choir. Money from the stalls goes to the library fund.' }),
      ev('e4', { title: 'Winter Art & Clay Workshop', category: 'Workshop', date: d(-1), end_date: d(1), start_time: '10:00', end_time: '13:00', venue: 'Art Room 2', status: 'In Progress', max_participants: 40, budget: 12000,
        description: 'Three morning sessions on clay modelling, Warli painting and recycled-paper craft with a visiting artist. Materials are provided, bring an old shirt as an apron.' }),
      ev('e5', { title: 'Term 2 Parent-Teacher Meet', category: 'Parent-Teacher', date: d(3), start_time: '09:30', end_time: '13:00', venue: 'Classrooms - Block A', status: 'Open for Registration', max_participants: 300, budget: 5000, organizer_id: 'u1',
        description: 'Report cards for the half-yearly exams will be handed over. Parents can book a slot so the class teacher is not crowded at once. Subject teachers will be available in the staff room.' }),
      ev('e6', { title: 'Inter-House Quiz Finals', category: 'Academic', date: d(-18), start_time: '14:00', end_time: '16:30', venue: 'Seminar Hall', status: 'Completed', max_participants: 120, budget: 8000,
        description: 'Final round of the inter-house quiz between Ruby, Emerald, Sapphire and Topaz houses. Topics: general knowledge, science, sports and Tamil Nadu history.' }),
      ev('e7', { title: 'Diwali Cultural Evening', category: 'Cultural', date: d(-40), start_time: '17:00', end_time: '20:30', venue: 'Open Air Theatre', status: 'Completed', max_participants: 400, budget: 55000,
        description: 'Classical dance, a skit by Class 9, the school band and a rangoli competition. Safe, cracker-free celebration with diyas made by the students.' }),
      ev('e8', { title: 'Annual Day - Rhythms of India', category: 'Cultural', date: d(45), start_time: '17:30', end_time: '21:00', venue: 'School Auditorium', status: 'Planning', max_participants: 600, budget: 150000,
        description: 'Our biggest event of the year. Every class performs a dance or drama from a different state of India. Auditions start next week, costume list will be shared by class teachers.' }),
      ev('e9', { title: 'Robotics Bootcamp for Grade 8', category: 'Workshop', date: d(30), start_time: '09:00', end_time: '15:00', venue: 'Computer Lab', status: 'Planning', max_participants: 30, budget: 20000, organizer_id: 'u3',
        description: 'One-day hands-on bootcamp with Arduino kits. Students will build a line-following robot in teams of three. Limited to 30 seats.' }),
      ev('e10', { title: 'Inter-School Football Cup', category: 'Sports', date: d(-8), start_time: '07:30', end_time: '12:00', venue: 'Corporation Ground, Adyar', status: 'Cancelled', max_participants: 160, budget: 25000, organizer_id: 'u3',
        description: 'Under-14 football tournament with 8 schools. Cancelled because of the heavy rain alert - new date will be announced.' }),
      ev('e11', { title: "Children's Day Fun Fair", category: 'Celebration', date: d(-27), start_time: '09:00', end_time: '13:00', venue: 'Main Courtyard', status: 'Completed', max_participants: 300, budget: 30000,
        description: 'Teachers performed for the students! Games stalls, magic show and a surprise lunch for all kids.' })
    ];

    /* ---------- registrations ---------- */
    const first = ['Aarav', 'Diya', 'Rahul', 'Ananya', 'Karthik', 'Meera', 'Vikram', 'Ishita', 'Rohan', 'Nila', 'Harini', 'Siddharth', 'Pooja', 'Adithya', 'Kavin', 'Shruti', 'Varun', 'Janani', 'Farhan', 'Sana', 'Dev', 'Lavanya', 'Nikhil', 'Priya', 'Tanvi', 'Yash', 'Bhavya', 'Gokul', 'Riya', 'Surya', 'Aisha', 'Kabir', 'Divya', 'Manoj', 'Keerthi', 'Joel'];
    const last = ['Sharma', 'Krishnan', 'Iyer', 'Reddy', 'Menon', 'Pillai', 'Shah', 'Nair', 'Subramanian', 'Das', 'Fernandes', 'Khan', 'Rao', 'Venkat', 'Gupta', 'Joseph', 'Balaji', 'Mathew'];
    const plan = { e1: 30, e2: 40, e3: 28, e4: 22, e5: 34, e6: 26, e7: 40, e9: 6, e10: 12, e11: 30 };
    const codes = { e1: 'SCI', e2: 'SPD', e3: 'CAR', e4: 'ART', e5: 'PTM', e6: 'QIZ', e7: 'DIW', e8: 'ANN', e9: 'ROB', e10: 'FBC', e11: 'CDF' };
    const registrations = [];
    let rc = 1;
    for (const e of events) {
      const n = plan[e.id] || 0;
      for (let i = 0; i < n; i++) {
        let type = 'Student';
        const roll = rand();
        if (e.category === 'Parent-Teacher') type = roll < 0.8 ? 'Parent' : 'Teacher';
        else if (roll > 0.93) type = 'Teacher';
        else if (roll > 0.85) type = 'Parent';
        else if (roll > 0.82 && e.category !== 'Sports') type = 'Guest Speaker';
        const fn = pick(first), ln = pick(last);
        const name = (type === 'Guest Speaker' ? 'Dr. ' : '') + fn + ' ' + ln;
        const regDay = e.status === 'Completed' || e.status === 'Cancelled' || e.status === 'In Progress'
          ? addDays(e.date, -Math.floor(4 + rand() * 20)) : addDays(T, -Math.floor(rand() * 12));
        let checked = false;
        if (e.status === 'Completed') checked = rand() < 0.88;
        if (e.status === 'In Progress') checked = rand() < 0.7;
        registrations.push({
          id: 'r' + rc,
          event_id: e.id,
          code: codes[e.id] + '-' + String(i + 1).padStart(3, '0'),
          participant_name: name,
          participant_type: type,
          class_section: type === 'Student' ? (6 + Math.floor(rand() * 7)) + '-' + 'ABCD'[Math.floor(rand() * 4)] : '',
          email: (fn + '.' + ln).toLowerCase() + (Math.floor(rand() * 90) + 10) + '@gmail.com',
          phone: '+91 9' + Math.floor(100000000 + rand() * 899999999),
          registration_date: regDay,
          check_in_status: checked ? 'Checked In' : 'Not Checked In',
          checked_in_at: checked ? e.date + 'T' + e.start_time : ''
        });
        rc++;
      }
    }

    /* ---------- schedules ---------- */
    let sc = 1;
    const sess = (event_id, date, session_title, speaker, start_time, end_time, location) =>
      ({ id: 's' + sc++, event_id, date, session_title, speaker, start_time, end_time, location });
    const schedules = [
      sess('e1', d(6), 'Inauguration & lamp lighting', 'Mrs. Lakshmi Narayanan', '09:00', '09:30', 'Auditorium stage'),
      sess('e1', d(6), 'Project stalls open - Junior group', 'Class teachers 6-8', '09:30', '12:00', 'Auditorium + Corridor'),
      sess('e1', d(6), 'Judging round 1', 'Dr. Ramesh Babu (Anna Univ.)', '10:30', '12:30', 'Auditorium'),
      sess('e1', d(6), 'Lunch break', '-', '12:30', '13:15', 'Canteen'),
      sess('e1', d(6), 'Senior group demos & judging', 'Dr. Ramesh Babu', '13:15', '15:15', 'Physics & Chemistry labs'),
      sess('e1', d(6), 'Results and prize distribution', 'Chief guest', '15:30', '16:00', 'Auditorium stage'),
      sess('e2', d(22), 'March past & oath', 'House captains', '08:00', '08:45', 'School Ground'),
      sess('e2', d(22), '100 m and 200 m heats', 'Mr. Joseph Fernandes', '09:00', '10:30', 'Track'),
      sess('e2', d(22), 'Kho-kho & tug of war', 'PE department', '10:30', '12:30', 'Ground - North side'),
      sess('e2', d(22), 'Lunch', '-', '12:30', '13:30', 'Canteen'),
      sess('e2', d(22), 'Relay finals', 'PE department', '13:30', '15:00', 'Track'),
      sess('e2', d(22), "Parents' race", 'Sneha Iyer', '15:00', '15:30', 'Track'),
      sess('e2', d(22), 'Prize distribution', 'Chief guest', '16:00', '17:00', 'Main stage'),
      sess('e3', d(12), 'Stalls open', 'Class 11 & 12 stall owners', '10:00', '14:30', 'Main Courtyard'),
      sess('e3', d(12), 'Carol singing', 'School choir', '11:00', '11:45', 'Courtyard stage'),
      sess('e3', d(12), 'Santa corner (KG - Class 2)', 'Arun Kumar', '12:00', '13:00', 'Primary block'),
      sess('e3', d(12), 'Lucky draw', 'Kavya Raghavan', '14:30', '15:00', 'Courtyard stage'),
      sess('e4', d(-1), 'Day 1 - Clay modelling basics', 'Ms. Revathi Shankar (artist)', '10:00', '13:00', 'Art Room 2'),
      sess('e4', d(0), 'Day 2 - Warli painting', 'Ms. Revathi Shankar', '10:00', '13:00', 'Art Room 2'),
      sess('e4', d(1), 'Day 3 - Recycled paper craft + display', 'Ms. Revathi Shankar', '10:00', '13:00', 'Art Room 2'),
      sess('e5', d(3), 'Class 6-8 parents', 'Class teachers', '09:30', '11:00', 'Block A - ground floor'),
      sess('e5', d(3), 'Class 9-10 parents', 'Class teachers', '11:00', '12:00', 'Block A - first floor'),
      sess('e5', d(3), 'Class 11-12 parents + career talk', 'Mr. Joseph Fernandes', '12:00', '13:00', 'Seminar Hall'),
      sess('e6', d(-18), 'Written prelims', 'Quiz club', '14:00', '14:45', 'Seminar Hall'),
      sess('e6', d(-18), 'Final stage rounds', 'Quiz master: Mr. Ravi Shankar', '15:00', '16:15', 'Seminar Hall'),
      sess('e6', d(-18), 'Results', 'Principal', '16:15', '16:30', 'Seminar Hall'),
      sess('e7', d(-40), 'Welcome & diya lighting', 'Principal', '17:00', '17:20', 'Open Air Theatre'),
      sess('e7', d(-40), 'Bharatanatyam - Class 8', 'Dance teacher', '17:20', '17:50', 'Stage'),
      sess('e7', d(-40), 'Skit: "Lights of Hope" - Class 9', 'Kavya Raghavan', '17:50', '18:30', 'Stage'),
      sess('e7', d(-40), 'School band', 'Music department', '18:30', '19:15', 'Stage'),
      sess('e7', d(-40), 'Rangoli results', 'Judges', '19:15', '19:45', 'Courtyard'),
      sess('e7', d(-40), 'Dinner', '-', '19:45', '20:30', 'Canteen lawn'),
      sess('e8', d(45), 'Welcome dance', 'Class 5', '17:30', '17:50', 'Auditorium'),
      sess('e8', d(45), 'North India segment', 'Classes 6-8', '17:50', '18:50', 'Auditorium'),
      sess('e8', d(45), 'South India segment', 'Classes 9-10', '19:00', '20:00', 'Auditorium'),
      sess('e8', d(45), 'Annual report & prizes', 'Principal', '20:00', '21:00', 'Auditorium'),
      sess('e9', d(30), 'Intro to Arduino', 'Robotics club mentor', '09:00', '10:30', 'Computer Lab'),
      sess('e9', d(30), 'Build the robot', 'Teams of 3', '10:45', '13:30', 'Computer Lab'),
      sess('e9', d(30), 'Race & demo', 'Mr. Joseph Fernandes', '14:00', '15:00', 'Indoor court')
    ];

    /* ---------- resources ---------- */
    let rsc = 1;
    const res = (event_id, resource_name, type, quantity, status, cost = 0) => ({ id: 'rs' + rsc++, event_id, resource_name, type, quantity, status, cost });
    const resources = [
      res('e1', 'School Auditorium', 'Venue', 1, 'Reserved'),
      res('e1', 'Display tables', 'Equipment', 60, 'Reserved', 0),
      res('e1', 'Extension boards', 'Equipment', 25, 'Requested'),
      res('e1', 'Chart paper & sketch pens', 'Material', 200, 'Reserved', 3500),
      res('e1', 'Certificates (printed)', 'Material', 220, 'Requested', 4400),
      res('e2', 'School Ground', 'Venue', 1, 'Reserved'),
      res('e2', 'Starting pistol + whistles', 'Equipment', 4, 'Reserved'),
      res('e2', 'Medals (gold/silver/bronze)', 'Material', 90, 'Requested', 13500),
      res('e2', 'Shamiana / tent', 'Equipment', 3, 'Requested', 18000),
      res('e2', 'First-aid kit + nurse on duty', 'Equipment', 2, 'Reserved'),
      res('e3', 'Main Courtyard', 'Venue', 1, 'Reserved'),
      res('e3', 'Stall tables', 'Equipment', 24, 'Reserved'),
      res('e3', 'Fairy lights', 'Material', 40, 'Requested', 4000),
      res('e4', 'Art Room 2', 'Venue', 1, 'In Use'),
      res('e4', 'Clay (kg)', 'Material', 30, 'In Use', 2400),
      res('e4', 'Acrylic paint sets', 'Material', 20, 'In Use', 3000),
      res('e5', 'Classrooms - Block A', 'Venue', 14, 'Reserved'),
      res('e5', 'Token display + mic', 'Equipment', 1, 'Requested'),
      res('e7', 'Open Air Theatre', 'Venue', 1, 'Returned'),
      res('e7', 'Sound system (rented)', 'Equipment', 1, 'Returned', 12000),
      res('e7', 'Clay diyas', 'Material', 400, 'Returned', 2000),
      res('e8', 'School Auditorium', 'Venue', 1, 'Requested'),
      res('e8', 'Costumes (rented)', 'Material', 180, 'Requested', 45000),
      res('e9', 'Arduino kits', 'Equipment', 10, 'Requested', 15000),
      res('e9', 'Computer Lab', 'Venue', 1, 'Reserved'),
      res('e2', 'School bus for guests', 'Transport', 1, 'Requested', 2500)
    ];

    /* ---------- volunteers ---------- */
    let vc = 1;
    const vol = (event_id, name, role, contact, availability, tasks, email = '') => ({
      id: 'v' + vc++, event_id, name, role, contact, email, availability,
      assigned_tasks: tasks.map((t, i) => ({ id: 't' + vc + '-' + i, text: t[0], done: !!t[1] }))
    });
    const volunteers = [
      vol('e1', 'Arun Kumar', 'Stall coordinator', '+91 98430 44556', 'Full day', [['Put up stall numbers', 0], ['Arrange extension boards in labs', 0], ['Help judges with score sheets', 0]], 'arun@eventschool.in'),
      vol('e1', 'Harini Reddy', 'Registration desk', '+91 98765 11122', 'Morning', [['Print registration list', 1], ['Set up help desk at gate', 0]]),
      vol('e1', 'Mr. Prakash Menon', 'Judge assistant', '+91 98765 22233', 'Afternoon', [['Collect score sheets', 0]]),
      vol('e2', 'Sneha Iyer', 'Parents race in-charge', '+91 98440 55667', 'Afternoon', [['Collect parent names for race', 0], ['Arrange finishing tape', 0]], 'sneha@eventschool.in'),
      vol('e2', 'Varun Shah', 'Track marshal', '+91 98765 33344', 'Full day', [['Lime marking of track', 0], ['Manage lane assignments', 0]]),
      vol('e2', 'Arun Kumar', 'House captain helper', '+91 98430 44556', 'Morning', [['Practice march past with Ruby house', 1], ['Collect house flags', 0]], 'arun@eventschool.in'),
      vol('e3', 'Sneha Iyer', 'Food stall supervisor', '+91 98440 55667', 'Full day', [['Check food stall hygiene list', 0], ['Collect stall cash at 3 PM', 0]], 'sneha@eventschool.in'),
      vol('e3', 'Divya Pillai', 'Decoration team lead', '+91 98765 44455', 'Morning', [['Buy fairy lights', 1], ['Make the Santa corner backdrop', 0]]),
      vol('e4', 'Ishita Nair', 'Workshop helper', '+91 98765 55566', 'Morning', [['Lay newspaper on tables', 1], ['Collect finished pieces for display', 0]]),
      vol('e5', 'Arun Kumar', 'Parent guide', '+91 98430 44556', 'Morning', [['Guide parents to classrooms', 0], ['Hand out token numbers', 0]], 'arun@eventschool.in'),
      vol('e7', 'Kabir Khan', 'Backstage manager', '+91 98765 66677', 'Evening', [['Cue list for performers', 1], ['Curtain operation', 1]]),
      vol('e7', 'Riya Das', 'Rangoli judge helper', '+91 98765 77788', 'Evening', [['Photograph all rangolis', 1]]),
      vol('e8', 'Nila Krishnan', 'Audition helper', '+91 98765 88899', 'Not available this week', [['Prepare audition time slots', 0]]),
      vol('e6', 'Rohan Joseph', 'Score keeper', '+91 98765 99900', 'Afternoon', [['Update score board', 1]])
    ];

    /* ---------- budget ---------- */
    let bc = 1;
    const bud = (event_id, category, description, amount, type, date) => ({ id: 'b' + bc++, event_id, category, description, amount, type, date });
    const budget = [
      bud('e1', 'School Fund', 'Allocated from science department fund', 30000, 'Income', d(-20)),
      bud('e1', 'Sponsorship', 'Sponsor: local stationery shop', 10000, 'Income', d(-10)),
      bud('e1', 'Materials', 'Chart paper, sketch pens, glue', 3500, 'Expense', d(-6)),
      bud('e1', 'Printing', 'Certificates and banners', 6200, 'Expense', d(-3)),
      bud('e1', 'Prizes & Certificates', 'Trophies for top 3 (x2 groups)', 7800, 'Expense', d(-2)),
      bud('e2', 'School Fund', 'Sports budget 2026-27', 60000, 'Income', d(-25)),
      bud('e2', 'Prizes & Certificates', 'Medals advance', 8000, 'Expense', d(-5)),
      bud('e2', 'Decoration', 'House flags and bunting', 4500, 'Expense', d(-4)),
      bud('e3', 'Ticket / Entry Fee', 'Stall booking fee (24 stalls)', 24000, 'Income', d(-7)),
      bud('e3', 'School Fund', 'Celebrations fund', 25000, 'Income', d(-15)),
      bud('e3', 'Decoration', 'Fairy lights, star lanterns', 6800, 'Expense', d(-2)),
      bud('e3', 'Food & Refreshments', 'Cake for staff and helpers', 2400, 'Expense', d(-1)),
      bud('e4', 'School Fund', 'Art department', 12000, 'Income', d(-14)),
      bud('e4', 'Materials', 'Clay and paint sets', 5400, 'Expense', d(-3)),
      bud('e4', 'Miscellaneous', 'Artist honorarium', 6000, 'Expense', d(-1)),
      bud('e5', 'Printing', 'Report card covers', 1800, 'Expense', d(-4)),
      bud('e5', 'Food & Refreshments', 'Tea and biscuits for parents', 1500, 'Expense', d(-1)),
      bud('e6', 'School Fund', 'Quiz club', 8000, 'Income', d(-30)),
      bud('e6', 'Prizes & Certificates', 'Books as prizes', 4200, 'Expense', d(-19)),
      bud('e6', 'Food & Refreshments', 'Snacks for teams', 1600, 'Expense', d(-18)),
      bud('e7', 'School Fund', 'Celebrations fund', 40000, 'Income', d(-60)),
      bud('e7', 'Sponsorship', 'Sponsor: Sri Balaji Sweets', 15000, 'Income', d(-50)),
      bud('e7', 'Sound & Lights', 'Sound system rent', 12000, 'Expense', d(-41)),
      bud('e7', 'Decoration', 'Flowers, diyas, rangoli powder', 9600, 'Expense', d(-42)),
      bud('e7', 'Food & Refreshments', 'Dinner for performers', 18500, 'Expense', d(-40)),
      bud('e7', 'Prizes & Certificates', 'Rangoli prizes', 3000, 'Expense', d(-40)),
      bud('e8', 'School Fund', 'Annual day advance', 50000, 'Income', d(-5)),
      bud('e8', 'Sound & Lights', 'Advance to light vendor', 15000, 'Expense', d(-2)),
      bud('e9', 'Sponsorship', 'Alumni donation for kits', 20000, 'Income', d(-3)),
      bud('e10', 'Transport', 'Bus booking (refund pending)', 3500, 'Expense', d(-12)),
      bud('e11', 'School Fund', 'Celebrations fund', 30000, 'Income', d(-35)),
      bud('e11', 'Food & Refreshments', 'Lunch for 300 kids', 21000, 'Expense', d(-27)),
      bud('e11', 'Miscellaneous', 'Magician fee', 5000, 'Expense', d(-27))
    ];

    /* ---------- gallery (art: keys draw an illustration) ---------- */
    let gc = 1;
    const pic = (event_id, art, caption, daysAgo, by) => ({ id: 'g' + gc++, event_id, image_url: 'art:' + art, caption, upload_date: d(-daysAgo), uploaded_by: by });
    const gallery = [
      pic('e7', 'stage:7', 'Class 9 skit "Lights of Hope" - final scene', 40, 'u2'),
      pic('e7', 'party:3', 'Courtyard lit up with student-made diyas', 40, 'u2'),
      pic('e7', 'stage:12', 'School band performing their last song', 39, 'u4'),
      pic('e6', 'board:4', 'Sapphire house answering the rapid fire round', 18, 'u2'),
      pic('e6', 'board:9', 'Score board after round 3', 18, 'u4'),
      pic('e11', 'party:8', 'Balloon arch at the entrance', 27, 'u5'),
      pic('e11', 'stage:2', 'Teachers dance surprise for the kids!', 27, 'u2'),
      pic('e4', 'easel:5', 'Day 1 - first clay pots drying', 1, 'u5'),
      pic('e4', 'easel:11', 'Warli painting in progress', 0, 'u2'),
      pic('e2', 'track:6', 'Practice session for the relay team', 3, 'u3'),
      pic('e5', 'classroom:1', 'Last term PTM - Class 8B', 60, 'u1')
    ];

    /* ---------- feedback ---------- */
    let fc = 1;
    const fb = (event_id, name, type, rating, comment, daysAgo) => ({ id: 'f' + fc++, event_id, name, participant_type: type, rating, comment, date: d(-daysAgo) });
    const feedback = [
      fb('e7', 'Mrs. Priya Menon', 'Parent', 5, 'Beautifully organised. The skit made many of us emotional. Parking could be better.', 39),
      fb('e7', 'Diya Sharma', 'Student', 4, 'Loved the band! Sound was a bit loud in the front rows.', 39),
      fb('e7', 'Mr. Faisal Khan', 'Parent', 5, 'Glad it was cracker-free. Thank you teachers.', 38),
      fb('e7', 'Ms. Janani Rao', 'Teacher', 4, 'Rehearsal schedule was tight, next time start a week earlier.', 38),
      fb('e6', 'Karthik Iyer', 'Student', 5, 'Best quiz ever, the buzzer round was super fun.', 17),
      fb('e6', 'Ms. Lavanya Das', 'Teacher', 4, 'Questions were good. Need a bigger screen for the audience.', 17),
      fb('e6', 'Meera Pillai', 'Student', 3, 'Prelims were too long.', 17),
      fb('e11', 'Rohan Reddy', 'Student', 5, 'The magic show was awesome!!', 26),
      fb('e11', 'Mrs. Shruti Nair', 'Parent', 4, 'Kids enjoyed a lot. Lunch queue was long.', 26),
      fb('e4', 'Ananya Venkat', 'Student', 5, 'Made my first clay pot :) want more workshops like this', 0)
    ];

    /* ---------- simulated emails / notifications ---------- */
    const notifications = [
      { id: 'n1', to: 'All parents (Class 6-12)', subject: 'Science Fair on ' + fmtDate(d(6)) + ' - you are invited', body: 'Dear Parent, the Annual Science Fair will be held in the School Auditorium. Visiting hours for parents: 11 AM to 4 PM.', event_id: 'e1', sent_at: iso(60 * 26), sent_by: 'u2' },
      { id: 'n2', to: 'Registered participants', subject: 'Reminder: Winter Art & Clay Workshop starts tomorrow', body: 'Please bring an old shirt to use as an apron. Sessions start at 10 AM in Art Room 2.', event_id: 'e4', sent_at: iso(60 * 30), sent_by: 'u2' },
      { id: 'n3', to: 'All volunteers', subject: 'Sports Day volunteer briefing', body: 'Volunteer briefing in the PE room on Monday after school.', event_id: 'e2', sent_at: iso(60 * 50), sent_by: 'u3' },
      { id: 'n4', to: 'All parents (Class 6-12)', subject: 'Football Cup cancelled due to rain alert', body: 'The Inter-School Football Cup is cancelled because of the heavy rain warning. New dates will be shared soon.', event_id: 'e10', sent_at: iso(60 * 24 * 9), sent_by: 'u3' },
      { id: 'n5', to: 'Registered participants', subject: 'Thank you for attending the Quiz Finals', body: 'Congratulations to Emerald house! Please share your feedback on EventSchool.', event_id: 'e6', sent_at: iso(60 * 24 * 17), sent_by: 'u2' }
    ];

    /* ---------- activity log ---------- */
    const activity = [
      { id: 'a1', text: 'Sneha Iyer uploaded a photo to Winter Art & Clay Workshop', icon: 'fa-image', at: iso(35), user_id: 'u5' },
      { id: 'a2', text: 'Arun Kumar checked in 6 participants for Winter Art & Clay Workshop', icon: 'fa-clipboard-check', at: iso(80), user_id: 'u4' },
      { id: 'a3', text: 'Kavya Raghavan added an expense of ₹2,400 to Christmas & New Year Carnival', icon: 'fa-indian-rupee-sign', at: iso(160), user_id: 'u2' },
      { id: 'a4', text: 'Joseph Fernandes requested 90 medals for Annual Sports Day', icon: 'fa-box', at: iso(60 * 5), user_id: 'u3' },
      { id: 'a5', text: 'Kavya Raghavan opened registrations for Annual Science Fair 2026', icon: 'fa-door-open', at: iso(60 * 22), user_id: 'u2' },
      { id: 'a6', text: 'Lakshmi Narayanan created Annual Day - Rhythms of India', icon: 'fa-calendar-plus', at: iso(60 * 24 * 2), user_id: 'u1' }
    ];

    const settings = [{ id: 'app', schoolName: 'Riverbend Higher Secondary School', academicYear: '2026-27', city: 'Chennai', emailNotifications: true }];

    return { users, events, registrations, schedules, resources, volunteers, budget, gallery, feedback, notifications, activity, settings };
  }
};
