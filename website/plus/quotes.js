/* Offline daily motivation. 101 x 41 x 103 x 29 = 12,369,167 distinct messages, built on demand.
   The four list lengths are primes, so a running counter visits every combination once before any repeats. */
(function (root) {
  'use strict';
  var split = function (s) { return s.trim().split('\n').map(function (x) { return x.trim(); }); };
  var ACTIONS = split(`
Begin the task you have been putting off
Take one honest step
Give your full attention to a single thing
Finish what is already in front of you
Write down the one thing that matters most
Keep the promise you made to yourself
Choose progress over polish
Ask the question you have been holding back
Clear one small corner of your world
Say thank you to someone who helped you
Protect an hour for deep work
Drink a glass of water and reset
Learn one thing you did not know
Put your phone aside and listen
Tidy your desk and your plan
Send the message that moves things forward
Do the hardest part first
Break the big goal into a tiny next move
Show up even if it is only for ten minutes
Read a few pages that stretch your mind
Speak to yourself the way you would to a friend
Review your budget with calm eyes
Stretch and breathe deeply
Close one open loop
Offer help without keeping score
Practise the skill you want to own
Note three things that went well
Decide what you will not do
Make the call you have been delaying
Walk a little and let your thoughts settle
Save a small amount for your future
Plan tomorrow while today is still clear
Forgive yourself for a slow start
Try the new approach
Simplify one complicated thing
Put first things first
Celebrate a small win
Lend your ears before your opinion
Return to the goal you set aside
Do one kind thing quietly
Turn a worry into a written next step
Give your best to an ordinary job
Set a gentle boundary
Start before you feel ready
Check your direction before your speed
Water the habit you want to grow
Share what you know generously
Trade one distraction for one page of progress
Look for the lesson in the setback
Prepare well for one important thing
Speak clearly about what you need
Keep your workspace ready for focus
Follow your curiosity for a while
Count what you have before what you lack
Make room for rest without guilt
Reach out to an old friend
Organise one folder or file
Sketch the idea before it fades
Pay one bill or settle one small duty
Choose the patient answer
Let your actions do the talking
Step outside and notice the sky
Improve yesterday's work a little
Commit to the next ten minutes
Name your priority out loud
Finish a draft without judging it
Give someone a sincere compliment
Stay with the problem a little longer
Put one good decision on repeat
Record your progress however small
Choose the courage to be a beginner
Listen to what your energy is telling you
Do one thing your future self will love
Replace a complaint with a request
Keep your word on something small
Look at the whole picture and pick one piece
Begin again without drama
Invest in your own learning
Make your next step easy to start
Trust the routine you built
Test your idea with a small experiment
Write the first line
Lighten the load by asking for help
Keep an open mind in one hard conversation
Notice who is cheering for you
Put your effort where you have a say
Leave one thing better than you found it
Pick up the thread where you dropped it
Honour a quiet moment
Treat a mistake as information
Aim for steady rather than spectacular
Give your plan a fair chance
Spend a moment on what you love
Turn good intentions into a calendar entry
Do the simple thing well
Stand tall and take a slow breath
Gather your notes and choose a path
Welcome honest feedback
Focus on the step and not the staircase
Make something that did not exist yesterday
  Leave space between one task and the next`);
  var TIMES = split(`
today
this morning
before noon
while your mind is fresh
at your own pace
with a calm heart
with quiet confidence
without waiting for perfect conditions
one minute at a time
before the day gets loud
with fresh eyes
in your own way
with patience
with a light smile
before doubt has its say
as if it matters
because you can
with steady hands
while the chance is here
before reaching for your feed
with full presence
in small calm moves
without comparing yourself to anyone
with an open mind
on your own terms
with gentle discipline
before the next distraction
with kindness toward yourself
with real curiosity
one breath at a time
while you still feel the spark
without rushing
with a clear intention
for the person you are becoming
with simple honesty
before you overthink it
with renewed hope
in the next quiet moment
with purpose
this very day
with whatever energy you have`);
  var RESULTS = split(`
you will thank yourself tonight
momentum will start to find you
the rest will feel lighter
your confidence will quietly grow
tomorrow will begin on better ground
you will see how capable you are
the path ahead will look clearer
small wins will begin to stack
your mind will have room to breathe
you will prove something to yourself
the fog will start to lift
courage will catch up with you
your future will get a head start
the day will belong to you
you will feel more like yourself
progress will stop feeling far away
one door may open to another
you will build trust in your own word
the work will teach you the next move
stress will lose some of its grip
you will notice how far you have come
good habits will take root
your goals will feel within reach
the hard part will look smaller
you will earn a restful evening
fresh ideas will find space to land
your focus will sharpen
people will feel your sincerity
you will gain a story worth telling
patience will reward you
you will replace worry with knowledge
the next step will reveal itself
your standards will rise naturally
you will have something real to show
peace of mind will follow
you will grow in ways no chart can show
your energy will have somewhere good to go
the momentum will carry into tomorrow
you will remember why you started
a calmer mind will guide you
your effort will compound
you will make tomorrow easier
the big dream will move one notch closer
you will feel proud for a good reason
clarity will replace guesswork
you will discover a strength you forgot
the hours will feel well spent
your life will gain a little order
you will be glad you did not wait
hope will have something to hold on to
your skill will sharpen without fuss
the people around you will benefit too
you will teach yourself that you can
a better pattern will begin
you will free up space for joy
the finish line will come into view
your character will do the rest
you will turn a wish into a plan
the noise will fade a little
you will stand on firmer ground
new confidence will take its place
your best work will have a chance to appear
you will make peace with the process
the day will leave a good mark
you will find that starting was the hardest part
steady results will speak for you
your heart will feel a bit lighter
you will lay one solid brick
opportunity will find you prepared
you will understand yourself better
the next challenge will not scare you as much
you will collect proof that change is possible
your calm will become contagious
you will close the day with gratitude
a little order will invite a lot of ease
you will see that enough can be beautiful
your persistence will start to show
the lesson will stay with you
you will be one step ahead of yesterday
your choices will begin to agree with your dreams
you will discover that slow still counts
life will feel a little more spacious
you will give luck something to work with
the mountain will look more like steps
you will have less to carry tomorrow
your self respect will grow
you will enjoy the view from a new place
your story will take a brighter turn
you will feel the quiet pride of follow through
the seeds you plant will have time to grow
you will meet the evening lighter
your attention will become your advantage
you will make room for what truly matters
a kinder day will unfold
you will move from hoping to doing
your resolve will get a little stronger
you will learn what works for you
the climb will become part of the joy
you will keep your own spark alive
things may surprise you in a good way
the version of you that you imagine will feel nearer
  you will give your good ideas a fair start
  the evening will feel more like your own`);
  var CLOSERS = split(`
You have more in you than you think.
Small steps still travel far.
Progress counts even when it is quiet.
Be patient and keep going.
Your pace is allowed to be your own.
Every fresh start is a real one.
Consistency beats intensity.
The effort itself is worth honouring.
You are not behind on your own life.
Courage often looks ordinary.
Done with care is good enough.
One good choice invites another.
Rest is part of the work.
What you repeat shapes who you become.
Keep it simple and sincere.
There is time to do this well.
Hope grows when you act on it.
Your story is still being written.
Calm is a kind of strength.
Today is a fine place to begin.
Kindness to yourself is fuel.
Direction matters more than speed.
A little better is still better.
You can restart at any hour.
Show yourself what follow through feels like.
Good things like steady company.
Let the doing settle the doubt.
Be proud of showing up.
Onward with a light heart.`);
  var LISTS = [ACTIONS, TIMES, RESULTS, CLOSERS], STEPS = [37, 17, 41, 11];
  var total = LISTS.reduce(function (n, l) { return n * l.length; }, 1);
  function quote(n) {
    var p = LISTS.map(function (l, i) { return l[(((n % total) * STEPS[i] + i * 7) % l.length + l.length) % l.length]; });
    return p[0] + ' ' + p[1] + ', and ' + p[2] + '. ' + p[3];
  }
  root.__dev3quotes = { quote: quote, total: total, lists: LISTS };
  if (typeof document === 'undefined') return;

  var KEY = '3dev_quote', memory = null;
  var day = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch (e) { return memory; } }
  function write(v) { memory = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function current(skip) {
    var s = read(), today = day();
    if (!s || typeof s.n !== 'number') s = { n: Math.floor(Date.now() / 864e5), day: today };
    else if (s.day !== today) s = { n: s.n + 1, day: today };
    if (skip) s = { n: s.n + 1, day: today };
    write(s);
    return quote(s.n);
  }
  var box = null;
  function paint(skip) {
    if (!box || !box.isConnected) return;
    var text = current(skip), p = box.querySelector('p');
    if (p.textContent !== text) { p.textContent = text; p.classList.remove('d3-in'); void p.offsetWidth; p.classList.add('d3-in'); }
  }
  function button(label, glyph, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = glyph; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', fn);
    return b;
  }
  root.__dev3quote = function (node) {
    if (!node) return;
    box = node;
    if (!node.firstChild) {
      var p = document.createElement('p'); p.setAttribute('aria-live', 'polite');
      node.append(p, button('Show another quote', '↻', function () { paint(true); }), button('Copy quote', '⧉', function () {
        var say = function (m) { if (root.__d3) root.__d3.toast(m); };
        if (!navigator.clipboard) return say('Copy is not available here.');
        navigator.clipboard.writeText(p.textContent).then(function () { say('Quote copied.'); }, function () { say('Could not copy.'); });
      }));
    }
    paint(false);
  };
  setInterval(function () { paint(false); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(false); });
})(typeof window !== 'undefined' ? window : globalThis);
