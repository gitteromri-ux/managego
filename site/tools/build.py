#!/usr/bin/env python3
"""Build the ManageGo preview pages on Brand Book v2. Shared head, nav and footer live here once.
Run: python3 site/tools/build.py   (writes site/*.html)

Facts allowed on the site (verified on managego.com or in the audit):
from $1 per unit a month, $200 monthly minimum, rated 4.8 on Capterra,
built in Brooklyn since 2008, next-business-day funding, integrates with Yardi and Rent Manager.

Renders come from the brand book (brand/img). A fold with no matching render is text only.
"""
from pathlib import Path
from html import escape

SITE = Path(__file__).resolve().parent.parent
DEMO = 'book-a-demo.html'

NAV = [
    ('platform.html', 'Platform'),
    ('who-its-for.html', 'Who it’s for'),
    ('pricing.html', 'Pricing'),
    ('about.html', 'About'),
    ('resources.html', 'Resources'),
]

ALT = {
    'lintel': 'A brass lintel resting on three travertine pillars, on a travertine base, against a dark ground.',
    'payments': 'A brass mail slot set in a travertine wall, with an envelope coming through it.',
    'accounting': 'A dark leather ledger with brass corners and clasp, lying on travertine.',
    'maintenance': 'A brass tap with a white porcelain handle set in a travertine block, a drop of water at the spout.',
    'leasing': 'A brass house key on a ring with a green glass fob, lying on travertine.',
    'resident': 'A small travertine house with a brass door and a softly lit green window.',
    'ai': 'A travertine tower banded in brass, its windows softly lit, seen from below.',
}


def media(name, *, priority=False):
    # Eager loading on purpose: every render is under 90 KB and must show even when a page is
    # captured or printed without being scrolled.
    pr = ' fetchpriority="high"' if priority else ''
    return (f'<figure class="media">'
            f'<img src="brand/img/{name}.webp" width="1100" height="1366" alt="{escape(ALT[name])}"{pr} decoding="async">'
            f'</figure>')


LOGO = '<img src="brand/logo/managego-logo.svg" width="160" height="30" alt="ManageGo">'


def head(title, desc):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(desc)}">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#050A08">
  <link rel="icon" href="brand/logo/managego-app-icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
  <link rel="preload" href="assets/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="brand/tokens/tokens.css">
  <link rel="stylesheet" href="assets/css/site.css">
  <link rel="stylesheet" href="assets/css/v3.css">
  <script type="importmap">{{"imports":{{"three":"./assets/vendor/three.module.min.js"}}}}</script>
  <script type="module" src="assets/js/hero3d.js"></script>
  <script>
    (function () {{
      var c = document.documentElement.classList; c.add('js');
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {{
        c.add('is-entering');
        document.addEventListener('DOMContentLoaded', function () {{
          requestAnimationFrame(function () {{ requestAnimationFrame(function () {{ c.remove('is-entering'); }}); }});
        }});
      }}
    }})();
  </script>
  <script defer src="https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js"></script>
  <script defer src="assets/js/main.js"></script>
  <script defer src="assets/js/wow.js"></script>
</head>'''


def nav(current):
    links = '\n        '.join(
        ('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if h == current else '', t)) for h, t in NAV)
    sheet = '\n          '.join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV)
    return f'''<body>
  <a class="skip" href="#main">Skip to content</a>
  <aside class="preview-note" aria-label="Preview notice"><p>Design preview, not the live website.</p></aside>
  <header class="nav">
    <div class="wrap nav__inner">
      <a class="logo" href="index.html">{LOGO}</a>
      <nav class="nav__links" aria-label="Main">
        {links}
      </nav>
      <a class="button button--small" href="{DEMO}">Book a demo</a>
      <button class="nav__menu" type="button" aria-expanded="false" aria-controls="nav-sheet">Menu</button>
      <div class="nav__sheet" id="nav-sheet" hidden>
        <nav aria-label="Main, mobile">
        <ul>
          <li><a href="index.html">Home</a></li>
          {sheet}
        </ul>
        </nav>
        <a class="button" href="{DEMO}">Book a demo</a>
      </div>
    </div>
  </header>
  <div class="veil" aria-hidden="true"></div>
  <main id="main">'''


FOOT = f'''  </main>
  <footer class="footer">
    <div class="wrap">
      <div class="footer__grid">
        <div class="footer__brand">
          <a class="logo" href="index.html">{LOGO}</a>
          <p>Rent payments, maintenance and accounting on top of the system you already use. Built in Brooklyn since 2008.</p>
        </div>
        <nav aria-label="Platform">
          <p class="footer__head">Platform</p>
          <ul>
            <li><a href="platform.html">Overview</a></li>
            <li><a href="payments.html">Payments</a></li>
            <li><a href="maintenance.html">Maintenance</a></li>
            <li><a href="accounting.html">Accounting</a></li>
            <li><a href="integrations.html">Integrations</a></li>
          </ul>
        </nav>
        <nav aria-label="Company">
          <p class="footer__head">Company</p>
          <ul>
            <li><a href="about.html">About</a></li>
            <li><a href="who-its-for.html">Who it’s for</a></li>
            <li><a href="security.html">Security</a></li>
            <li><a href="resources.html">Resources</a></li>
          </ul>
        </nav>
        <nav aria-label="Get started">
          <p class="footer__head">Get started</p>
          <ul>
            <li><a href="pricing.html">Pricing</a></li>
            <li><a href="{DEMO}">Book a demo</a></li>
          </ul>
        </nav>
      </div>
      <p class="footer__legal">Design preview prepared for ManageGo. Not the live website. Facts are limited to those verified on managego.com and in the ManageGo audit.</p>
    </div>
  </footer>
</body>
</html>
'''


def hero(h1, lead, obj, *, actions=None, xl=False):
    actions = actions or f'<a class="button" href="{DEMO}">Book a demo</a>'
    cls = 'h1 h1--xl' if xl else 'h1'
    return f'''
    <section class="hero" aria-labelledby="page-title">
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <h1 class="{cls}" id="page-title">{h1}</h1>
          <p class="lead">{lead}</p>
          <div class="hero__actions">{actions}</div>
        </div>
        <div class="hero__media">{media(obj, priority=True)}</div>
      </div>
    </section>'''


def scene(fid, h2, body, obj, *, ink=False, flip=False, link=None, extra=''):
    cls = 'fold scene' + (' fold--ink' if ink else '') + (' scene--flip' if flip else '')
    link_html = f'\n          <p><a class="textlink" href="{link[0]}">{link[1]}</a></p>' if link else ''
    return f'''
    <section class="{cls}" aria-labelledby="{fid}">
      <div class="wrap scene__grid">
        <div class="scene__copy reveal">
          <h2 class="h2" id="{fid}">{h2}</h2>
          <p class="body">{body}</p>{extra}{link_html}
        </div>
        <div class="scene__media">{media(obj)}</div>
      </div>
    </section>'''


def statement(fid, h2, body, *, link=None, extra='', tone=''):
    """A text-only fold, used where no brand render fits."""
    link_html = f'\n            <p><a class="textlink" href="{link[0]}">{link[1]}</a></p>' if link else ''
    extra_html = f'\n          <div class="statement__extra">{extra}\n          </div>' if extra else ''
    return f'''
    <section class="fold{tone}" aria-labelledby="{fid}">
      <div class="wrap">
        <div class="statement reveal">
          <h2 class="h2" id="{fid}">{h2}</h2>
          <div class="statement__body">
            <p class="body">{body}</p>{link_html}
          </div>{extra_html}
        </div>
      </div>
    </section>'''


def closing(obj='leasing'):
    return scene('closing-title', 'See it on your buildings.',
                 'Book a demo and the ManageGo team will walk you through it on the system you already use.',
                 obj, ink=True, flip=True,
                 extra=f'\n          <p><a class="button" href="{DEMO}">Book a demo</a></p>')


FACTS = '''
            <dl class="facts">
              <div><dt>4.8</dt><dd>rating on Capterra</dd></div>
              <div><dt>Since 2008</dt><dd>built in Brooklyn, New York</dd></div>
              <div><dt>Next business day</dt><dd>funding</dd></div>
              <div><dt>From $1</dt><dd>per unit a month, with a $200 monthly minimum</dd></div>
            </dl>'''


CALC = '''
        <form class="calc reveal" aria-label="Illustrative monthly cost" onsubmit="return false">
          <label class="calc__label" for="units">Units you manage</label>
          <output class="calc__units" for="units" id="units-out">250 units</output>
          <input class="calc__range" type="range" id="units" name="units" min="20" max="3000" step="10" value="250" aria-describedby="calc-formula calc-basis">
          <p class="calc__result" aria-live="polite"><span class="calc__amount">$250</span> <span class="calc__per">per month</span></p>
          <p class="calc__formula" id="calc-formula">250 units × $1 = $250</p>
          <p class="calc__basis" id="calc-basis">Illustration only. Monthly cost = units × $1, or the $200 monthly minimum if that is higher. Based on the starting price of $1 per unit a month; your quote may differ.</p>
        </form>'''


def text_fold(fid, h2, inner, *, lead=None, paper=False):
    cls = 'fold' + (' fold--paper' if paper else '')
    lead_html = f'\n          <p class="lead">{lead}</p>' if lead else ''
    return f'''
    <section class="{cls}" aria-labelledby="{fid}">
      <div class="wrap">
        <div class="section-head reveal">
          <h2 class="h2" id="{fid}">{h2}</h2>{lead_html}
        </div>{inner}
      </div>
    </section>'''


def hero3d():
    return f'''
    <section class="h3d" data-hero3d aria-labelledby="page-title">
      <div class="h3d__sticky">
        <canvas aria-hidden="true"></canvas>
        <div class="h3d__fallback">{media('lintel', priority=True)}</div>
        <div class="wrap h3d__copy">
          <h1 id="page-title" class="h3d__h1">Rent that <em>just works.</em></h1>
          <p class="h3d__lead">ManageGo runs rent payments, maintenance and accounting on top of the property management system you already use.</p>
          <div class="h3d__actions"><a class="button" href="{DEMO}">Book a demo</a><a class="textlink" href="platform.html">See the platform</a></div>
        </div>
        <div class="wrap h3d__beat" aria-hidden="true"><p>On top of the system <em>you already run.</em></p></div>
        <div class="h3d__scroll" aria-hidden="true">Scroll</div>
      </div>
    </section>'''


def wow_stack():
    return '''
    <section class="wow" aria-labelledby="wow-stack-title">
      <div class="wow__sticky"><div class="wrap wow__grid">
        <div>
          <h2 class="wow__h" id="wow-stack-title">Keep your system. <em>Add the layer.</em></h2>
          <p class="wow__p">Yardi or Rent Manager stays the foundation. ManageGo sits on top and runs the payments, the repairs and the books.</p>
        </div>
        <div class="stack" aria-hidden="true">
          <div class="stack__scene">
            <div class="slab slab--base">Yardi or Rent Manager<small>Your system of record</small></div>
            <div class="slab slab--mid"></div>
            <div class="slab slab--top">ManageGo<small>Payments. Maintenance. Accounting.</small></div>
          </div>
          <div class="chips"><span class="chip">Payments</span><span class="chip">Maintenance</span><span class="chip">Accounting</span></div>
        </div>
      </div></div>
    </section>'''


def wow_clock():
    return '''
    <section class="wow wow--clock" aria-labelledby="wow-clock-title">
      <div class="wow__sticky"><div class="wrap">
        <h2 class="wow__h" id="wow-clock-title" style="max-width:none;font-size:clamp(44px,5.4vw,88px)">Pay by 5pm. <em>Funded by 8am.</em></h2>
        <div class="clock__t" data-clock aria-hidden="true">5:00<small>PM</small></div>
        <p class="clock__lab" data-clock-label aria-live="off">Resident pays rent.</p>
        <div class="track" aria-hidden="true"><div class="track__fill"></div><div class="track__dot"></div></div>
        <div class="track__marks" aria-hidden="true"><span>5pm</span><span>Next business day</span><span>8am</span></div>
        <div class="nodes" aria-hidden="true">
          <div class="node on">Resident pays<small>Online, by 5pm</small></div>
          <div class="node">ManageGo processes<small>Overnight</small></div>
          <div class="node">You are funded<small>8am, next business day</small></div>
        </div>
      </div></div>
    </section>'''


PAGES = {}

PAGES['index.html'] = dict(
    title='ManageGo: rent that just works (design preview)',
    desc='Design preview of the ManageGo website. Rent payments, maintenance and accounting on top of the property management system you already use.',
    body=hero3d()
    + wow_stack()
    + scene('f-platform', 'Every building, one platform.', 'Payments, requests and the books for every building come together in one place, so your whole team works from the same picture.', 'ai', flip=True, link=('platform.html', 'How the platform fits together'))
    + wow_clock()
    + scene('f-pay', 'Every payment, one ledger.', 'Residents pay rent online and every payment lands in one ledger, with next-business-day funding.', 'payments', ink=True, link=('payments.html', 'Payments'))
    + scene('f-maint', 'Repairs, handed to the right person.', 'A resident sends a request. Your team sees what is needed, who is on it and when it is done.', 'maintenance', flip=True, link=('maintenance.html', 'Maintenance'))
    + scene('f-books', 'Books that stay in step.', 'Rent, charges and payments are recorded as they happen, so the books reflect what actually happened in the building.', 'accounting', link=('accounting.html', 'Accounting'))
    + scene('f-who', 'Made for everyone in the building.', 'Property managers, owners and tenants each get what they need from the same system.', 'resident', flip=True, link=('who-its-for.html', 'Who it’s for'))
    + statement('f-facts', 'Built in Brooklyn since 2008.', 'A few things we can say for certain.', link=('about.html', 'About ManageGo'), extra=FACTS, tone=' fold--emerald')
    + statement('f-price', 'From $1 per unit.', 'Per month, with a $200 monthly minimum.', link=('pricing.html', 'See pricing'), tone=' fold--mint')
    + closing(),
)

PAGES['platform.html'] = dict(
    title='Platform: ManageGo (design preview)',
    desc='Payments, maintenance and accounting in one place, on top of Yardi or Rent Manager.',
    body=hero('One platform on top of <em class="accent">your system.</em>',
              'Payments, maintenance and accounting in one place, working with Yardi or Rent Manager.', 'ai')
    + text_fold('p-parts', 'Four parts, one picture.', '''
        <ul class="list reveal">
          <li><a class="list__title" href="payments.html">Payments</a><p>Residents pay rent online. Funding arrives the next business day.</p></li>
          <li><a class="list__title" href="maintenance.html">Maintenance</a><p>Requests reach the right person, and everyone can see where each one stands.</p></li>
          <li><a class="list__title" href="accounting.html">Accounting</a><p>Rent, charges and payments recorded in one ledger.</p></li>
          <li><a class="list__title" href="integrations.html">Integrations</a><p>Works with Yardi and Rent Manager.</p></li>
        </ul>''')
    + scene('p-top', 'On top, not instead.', 'ManageGo integrates with Yardi and Rent Manager. Your team keeps the system it knows, and ManageGo adds the parts that make rent run.', 'lintel', flip=True, link=('integrations.html', 'Integrations'))
    + closing(),
)

PAGES['payments.html'] = dict(
    title='Payments: ManageGo (design preview)',
    desc='Online rent payments with next-business-day funding.',
    body=hero('Every payment, <em class="accent">one ledger.</em>',
              'Residents pay rent online. Every payment lands in one place, with next-business-day funding.', 'payments')
    + statement('pay-fund', 'Next-business-day funding.', 'Rent collected through ManageGo is funded the next business day, and payments work with Yardi and Rent Manager.', link=('integrations.html', 'Integrations'))
    + scene('pay-units', 'Every unit accounted for.', 'Each payment belongs to a unit, so you can see at a glance who has paid.', 'resident', flip=True, link=('accounting.html', 'Accounting'))
    + closing(),
)

PAGES['maintenance.html'] = dict(
    title='Maintenance: ManageGo (design preview)',
    desc='Maintenance requests that reach the right person.',
    body=hero('Repairs, handed to <em class="accent">the right person.</em>',
              'Residents send a request. Your team sees what is needed, who is on it and when it is done.', 'maintenance')
    + text_fold('m-flow', 'How a request moves.', '''
        <ol class="steps reveal">
          <li><h3>Request</h3><p>A resident describes the problem.</p></li>
          <li><h3>Assign</h3><p>The request goes to the person who will fix it.</p></li>
          <li><h3>Done</h3><p>The work is closed out and everyone can see it.</p></li>
        </ol>''', lead='An illustration of the flow. Your demo will show it with your own buildings.')
    + scene('m-loop', 'Everyone in the loop.', 'Residents, staff and managers each see the part of the request that matters to them.', 'resident', flip=True, link=('who-its-for.html', 'Who it’s for'))
    + closing(),
)

PAGES['accounting.html'] = dict(
    title='Accounting: ManageGo (design preview)',
    desc='Rent, charges and payments recorded in one ledger.',
    body=hero('Books that <em class="accent">stay in step.</em>',
              'Rent, charges and payments are recorded as they happen, in one ledger.', 'accounting')
    + scene('a-units', 'Every unit, in line.', 'Charges and payments sit with the unit they belong to, so the books read the way the building works.', 'resident', flip=True)
    + text_fold('a-sys', 'Alongside your system.', '''
        <ul class="list reveal">
          <li><span class="list__title">Yardi</span><p>ManageGo integrates with Yardi.</p></li>
          <li><span class="list__title">Rent Manager</span><p>ManageGo integrates with Rent Manager.</p></li>
        </ul>''', lead='ManageGo works with the system your accounting already depends on.')
    + closing(),
)

PAGES['integrations.html'] = dict(
    title='Integrations: ManageGo (design preview)',
    desc='ManageGo integrates with Yardi and Rent Manager.',
    body=hero('Keep Yardi. <em class="accent">Keep Rent Manager.</em>',
              'ManageGo integrates with Yardi and Rent Manager, so it works on top of the system you already run.', 'lintel')
    + text_fold('i-two', 'Two integrations.', '''
        <ul class="list reveal">
          <li><span class="list__title">Yardi</span><p>Keep Yardi as your system of record and run payments, maintenance and accounting through ManageGo.</p></li>
          <li><span class="list__title">Rent Manager</span><p>Keep Rent Manager as your system of record and run payments, maintenance and accounting through ManageGo.</p></li>
        </ul>''', lead='Using a different system? Ask in your demo.')
    + scene('i-top', 'The layer on top.', 'Your system stays the foundation. ManageGo sits on top of it, the way a lintel sits on its pillars.', 'ai', flip=True, link=('platform.html', 'The platform'))
    + closing(),
)

PAGES['who-its-for.html'] = dict(
    title='Who it’s for: ManageGo (design preview)',
    desc='ManageGo for property managers, owners and tenants.',
    body=hero('Made for everyone in <em class="accent">the building.</em>',
              'Property managers, owners and tenants each get what they need from the same system.', 'resident')
    + scene('w-pm', 'Property managers', 'Rent, repairs and the books in one place, on top of Yardi or Rent Manager.', 'ai', flip=True, link=('platform.html', 'The platform'))
    + scene('w-own', 'Owners', 'A ledger you can read, with next-business-day funding.', 'accounting', link=('accounting.html', 'Accounting'))
    + scene('w-ten', 'Tenants', 'Pay rent online and send a repair request without a phone call.', 'leasing', flip=True, link=('maintenance.html', 'Maintenance'))
    + closing('lintel'),
)

PAGES['pricing.html'] = dict(
    title='Pricing: ManageGo (design preview)',
    desc='From $1 per unit a month, with a $200 monthly minimum.',
    body=hero('From $1 <em class="accent">per unit.</em>',
              'Per month, with a $200 monthly minimum.', 'resident',
              actions=f'<a class="button" href="{DEMO}">Book a demo</a><a class="textlink" href="#calc-title">Try the illustration</a>')
    + text_fold('calc-title', 'See the starting price for your portfolio.', CALC, lead='Move the slider to your portfolio size. It is an illustration, not a quote.')
    + statement('pr-quote', 'Want an exact number?', 'Your quote depends on your portfolio. The ManageGo team will walk you through it in a demo.', link=(DEMO, 'Book a demo'))
    + closing(),
)

PAGES['about.html'] = dict(
    title='About: ManageGo (design preview)',
    desc='ManageGo has been built in Brooklyn, New York, since 2008.',
    body=hero('Built in Brooklyn <em class="accent">since 2008.</em>',
              'ManageGo has been built in Brooklyn, New York, since 2008.', 'lintel')
    + statement('ab-facts', 'What we can say for certain.', 'These are the facts this preview is allowed to state. Everything else waits for ManageGo to confirm it.', extra=FACTS)
    + scene('ab-top', 'On top of the system you already run.', 'ManageGo integrates with Yardi and Rent Manager, and adds payments, maintenance and accounting on top.', 'ai', flip=True, link=('integrations.html', 'Integrations'))
    + closing(),
)

PAGES['security.html'] = dict(
    title='Security: ManageGo (design preview)',
    desc='Questions to bring to your ManageGo demo about security.',
    body=hero('Ask us about <em class="accent">security.</em>',
              'Security details will be published here once ManageGo confirms them. Until then, bring your questions to a demo.', 'leasing')
    + text_fold('s-q', 'Questions to bring to your demo.', '''
        <ul class="list reveal">
          <li><span class="list__title">Payment data</span><p>How is resident payment information handled?</p></li>
          <li><span class="list__title">Access</span><p>Who on my team can see what?</p></li>
          <li><span class="list__title">Funding</span><p>How does money move from residents to our bank account?</p></li>
          <li><span class="list__title">Your system</span><p>How does ManageGo connect to Yardi or Rent Manager?</p></li>
        </ul>''')
    + closing('lintel'),
)

PAGES['resources.html'] = dict(
    title='Resources: ManageGo (design preview)',
    desc='Help, answers and the full feature list from ManageGo.',
    body=hero('Answers, <em class="accent">in one place.</em>',
              'Help and reference material from ManageGo.', 'accounting',
              actions='<a class="button" href="#r-links">Start here</a>')
    + text_fold('r-links', 'Start here.', '''
        <ul class="list reveal">
          <li><a class="list__title" href="https://www.managego.com/faq">Frequently asked questions</a><p>Answers from the ManageGo team, on managego.com.</p></li>
          <li><a class="list__title" href="https://www.managego.com/complete-feature-list">Complete feature list</a><p>Everything ManageGo does, on managego.com.</p></li>
          <li><a class="list__title" href="https://www.managego.com/pricing">Pricing on managego.com</a><p>The official pricing page.</p></li>
          <li><a class="list__title" href="https://www.managego.com/contact-us">Contact the team</a><p>Talk to someone at ManageGo.</p></li>
        </ul>''', lead='These links open the current managego.com.')
    + closing(),
)

PAGES['book-a-demo.html'] = dict(
    title='Book a demo: ManageGo (design preview)',
    desc='Book a ManageGo demo. Design preview: this form does not send.',
    body=hero('See it on <em class="accent">your buildings.</em>',
              'Tell us about your portfolio and the ManageGo team will walk you through ManageGo on the system you already use.', 'leasing',
              actions='<a class="button" href="#demo-form">Request a demo</a>')
    + f'''
    <section class="fold" aria-label="Demo request">
      <div class="wrap form__grid">
        <form class="form" id="demo-form" data-preview-form novalidate>
          <p class="form__note">Design preview: this form shows the layout only and does not send anything.</p>
          <div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required></div>
          <div class="field"><label for="f-email">Work email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="f-company">Company</label><input id="f-company" name="company" autocomplete="organization"></div>
          <div class="field"><label for="f-units">Units you manage</label><input id="f-units" name="units" type="number" min="1" inputmode="numeric"></div>
          <div class="field"><fieldset><legend>Your property management system</legend>
            <div class="choices">
              <label><input type="radio" name="pms" value="yardi"> Yardi</label>
              <label><input type="radio" name="pms" value="rent-manager"> Rent Manager</label>
              <label><input type="radio" name="pms" value="other"> Something else</label>
              <label><input type="radio" name="pms" value="none"> None yet</label>
            </div></fieldset></div>
          <div class="field"><label for="f-msg">What would you like to see?</label><textarea id="f-msg" name="message"></textarea></div>
          <p><button class="button" type="submit">Request a demo</button></p>
          <p class="form__status" role="status" tabindex="-1" hidden></p>
        </form>
        <div class="form__aside">
          <p class="body">ManageGo runs rent payments, maintenance and accounting on top of Yardi or Rent Manager. From $1 per unit a month, with a $200 monthly minimum.</p>
          {FACTS}
        </div>
      </div>
    </section>''',
)


def main():
    for name, p in PAGES.items():
        html = head(p['title'], p['desc']) + '\n' + nav(name) + p['body'] + '\n' + FOOT
        (SITE / name).write_text(html, encoding='utf-8')
    print('built', len(PAGES), 'pages')


if __name__ == '__main__':
    main()
