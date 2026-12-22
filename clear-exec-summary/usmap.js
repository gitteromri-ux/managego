/* ManageGo US focus-state map. Same engine and structure as the French Atelier
   "Mapstr" fold (MapLibre, dark basemap, tilted 3D stage, tabs, pins, click panel),
   rebuilt for the United States with extruded focus states. */
(function () {
  'use strict';
  var DATA = window.MG_MAP_DATA;
  var ATTRIB = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors © <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>';
  var US_BOUNDS = [[-124.6, 25.2], [-67.2, 48.6]], US_CENTER = [-96.2, 37.6], US_ZOOM = 3.72, MAP_PITCH = 48, MAP_BEARING = -8;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function narrow() { return (window.matchMedia && window.matchMedia('(max-width:760px)').matches) || window.innerWidth <= 760; }
  function courseById(id) { for (var i = 0; i < DATA.courses.length; i++) if (DATA.courses[i].id === id) return DATA.courses[i]; return DATA.courses[0]; }
  var ALL_ID = '__all__';
  var ALL_COURSE = (function () {
    var pins = [], order = [];
    DATA.courses.forEach(function (c) { c.pins.forEach(function (p) {
      var q = {}; for (var k in p) q[k] = p[k];
      q._ownerName = c.name; q._ownerLevel = c.level; q._ownerHref = c.href; pins.push(q); order.push(p.id);
    }); });
    return { id: ALL_ID, name: 'All ten states', level: 'The revised plan', href: '#state-cards', pins: pins, routeOrder: order, isAll: true };
  })();
  function courseByIdX(id) { return id === ALL_ID ? ALL_COURSE : courseById(id); }

  function mount(target) {
    var root = typeof target === 'string' ? document.querySelector(target) : (target || document.querySelector('#mapstr-mount'));
    if (!root || root.getAttribute('data-mapstr-ready') === '1') return null;
    root.setAttribute('data-mapstr-ready', '1');
    root.classList.add('ms-root'); root.classList.add('ms-compact');
    root.innerHTML = '';
    var shell = el('div', 'ms-shell'); root.appendChild(shell);
    var head = el('div', 'ms-head');
    head.innerHTML = '<span class="ms-eyebrow">Interactive map of the United States</span>' +
      '<h2 class="ms-title">Ten states, <span class="ms-ital">one plan</span></h2>' +
      '<p class="ms-tagline">' + esc(DATA.tagline) + '</p>';
    shell.appendChild(head);
    var tabs = el('div', 'ms-tabs'); tabs.setAttribute('role', 'tablist');
    (function () {
      var ta = el('button', 'ms-tab ms-tab-all', ''); ta.type = 'button'; ta.setAttribute('role', 'tab'); ta.dataset.course = ALL_ID;
      ta.innerHTML = '<span class="ms-tab-all-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 2.6 15.6 0 18M12 3c-2.6 2.4-2.6 15.6 0 18"/></svg></span>' +
        '<span class="ms-tab-text"><span class="ms-tab-level">The revised plan</span><span class="ms-tab-name">All ten states</span><span class="ms-tab-region">Home benchmark and two expansion waves</span></span>' +
        '<span class="ms-tab-all-cue" aria-hidden="true"><b>3</b>&nbsp;stages&nbsp;&middot;&nbsp;<b>10</b>&nbsp;states</span>';
      ta.setAttribute('aria-label', 'All ten focus states');
      ta.addEventListener('click', function () { setJourney(ALL_ID, true); });
      tabs.appendChild(ta);
    })();
    DATA.courses.forEach(function (c) {
      var t = el('button', 'ms-tab', ''); t.type = 'button'; t.setAttribute('role', 'tab'); t.dataset.course = c.id;
      t.innerHTML = '<span class="ms-tab-level">' + esc(c.shortLevel) + '</span><span class="ms-tab-name">' + esc(c.name) + '</span><span class="ms-tab-region">' + esc(c.region) + '</span>';
      t.addEventListener('click', function () { setJourney(c.id, true); });
      tabs.appendChild(t);
    });
    shell.appendChild(tabs);
    var stage = el('div', 'ms-stage');
    var mapEl = el('div', 'ms-map'); mapEl.id = 'ms-map-' + Math.random().toString(36).slice(2, 8); stage.appendChild(mapEl);
    var legend = el('div', 'ms-legend'); stage.appendChild(legend);
    var panel = el('aside', 'ms-panel'); panel.setAttribute('aria-hidden', 'true'); stage.appendChild(panel);
    var photoPop = el('figure', 'ms-photo-pop'); photoPop.setAttribute('aria-hidden', 'true'); stage.appendChild(photoPop);
    shell.appendChild(stage);

    var map = null, markers = [], activeCourse = null, ready = false, autoOpenTimer = null;
    if (typeof maplibregl === 'undefined') {
      stage.classList.add('ms-noscript');
      mapEl.innerHTML = '<div class="ms-fallback"><p>The interactive map is loading.</p><p class="ms-fallback-sub">If it does not appear, the ten state cards below carry the same data.</p></div>';
      buildLegend(ALL_COURSE); tabs.children[0].classList.add('active');
      return { root: root };
    }
    try {
    map = new maplibregl.Map({
      container: mapEl.id, style: 'https://tiles.openfreemap.org/styles/dark',
      center: US_CENTER, zoom: narrow() ? 2.35 : US_ZOOM, pitch: narrow() ? 30 : MAP_PITCH, bearing: narrow() ? 0 : MAP_BEARING,
      minZoom: 1.2, maxZoom: 9, maxPitch: 70, attributionControl: false, cooperativeGestures: true, dragRotate: true, pitchWithRotate: true
    });
    } catch (err) {
      stage.classList.add('ms-noscript'); root.setAttribute('data-map-live', 'static');
      buildLegend(ALL_COURSE); tabs.children[0].classList.add('active');
      Array.prototype.forEach.call(tabs.children, function (t) { t.addEventListener('click', function () { location.hash = '#state-cards'; }); });
      return { root: root };
    }
    map.on('style.load', function () {
      try {
        map.setPaintProperty('background', 'background-color', '#04050C');
        map.setPaintProperty('water', 'fill-color', '#070B22');
        map.setPaintProperty('landuse_park', 'fill-color', '#0A0F24');
        map.setPaintProperty('landcover_wood', 'fill-color', '#0A0F24');
      } catch (e) {}
    });
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIB }), 'bottom-right');
    map.once('load', function () { document.querySelectorAll('#mapstr .maplibregl-ctrl-attrib').forEach(function (e) { e.classList.remove('maplibregl-compact-show'); }); });
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right');

    function addStates(geo) {
      geo.features.forEach(function (f) {
        var d = DATA.focus[f.properties.name];
        f.properties.focus = d ? 1 : 0; f.properties.h = d ? d.h : 0; f.properties.color = d ? d.color : '#1b2444'; f.properties.sid = d ? d.id : '';
      });
      map.addSource('states', { type: 'geojson', data: geo });
      map.addLayer({ id: 'world-dim', type: 'background', paint: { 'background-color': '#04050C', 'background-opacity': 0.38 } });
      map.addLayer({ id: 'usa-fill', type: 'fill', source: 'states', paint: { 'fill-color': '#3D63FF', 'fill-opacity': 0.09 } });
      map.addLayer({ id: 'usa-line', type: 'line', source: 'states', paint: { 'line-color': '#A9C2FF', 'line-width': 0.8, 'line-opacity': 0.32 } });
      map.addLayer({ id: 'focus-glow', type: 'line', source: 'states', filter: ['==', ['get', 'focus'], 1], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#6F8CFF', 'line-width': 9, 'line-blur': 8, 'line-opacity': 0.6 } });
      map.addLayer({ id: 'focus-ext', type: 'fill-extrusion', source: 'states', filter: ['==', ['get', 'focus'], 1],
        paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.82, 'fill-extrusion-vertical-gradient': true } });
      map.on('click', 'focus-ext', function (e) {
        var sid = e.features && e.features[0] && e.features[0].properties.sid; if (!sid) return;
        var c = activeCourse || ALL_COURSE, p = null, idx = 0;
        c.pins.forEach(function (q, i) { if (q.id === sid) { p = q; idx = i; } });
        if (!p) { c = ALL_COURSE; c.pins.forEach(function (q, i) { if (q.id === sid) { p = q; idx = i; } }); setJourney(ALL_ID, false); }
        if (p) openStop(c, p, idx);
      });
      map.on('mouseenter', 'focus-ext', function () { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'focus-ext', function () { map.getCanvas().style.cursor = ''; });
    }
    map.on('load', function () {
      fetch('us-states.json').then(function (r) { return r.json(); }).then(function (geo) {
        try { addStates(geo); } catch (e) {}
        ready = true; setJourney(ALL_ID, false); root.setAttribute('data-map-live', '1');
      }).catch(function () { ready = true; setJourney(ALL_ID, false); });
    });
    map.on('error', function () {});

    function clearMarkers() { markers.forEach(function (m) { m.remove(); }); markers = []; }
    function buildMarkers(course) {
      clearMarkers();
      course.pins.forEach(function (p, idx) {
        var node = el('div', 'ms-marker' + (course.isAll ? ' ms-marker-dot' : ''));
        node.setAttribute('role', 'button'); node.setAttribute('tabindex', '0'); node.setAttribute('aria-label', p.city);
        var ab = String(p.id).toUpperCase(), pos = course.isAll ? ({ ny: ' ms-lp-top', nj: ' ms-lp-right', oh: ' ms-lp-left' }[p.id] || '') : '';
        if (pos) node.className += pos;
        node.innerHTML = '<span class="ms-marker-pin"></span><span class="ms-marker-label"><span class="ms-l-full">' + esc(course.isAll ? ab + ' ' + p.stat : (p.label || p.city)) + '</span><span class="ms-l-abbr">' + esc(ab) + '</span></span>';
        node.addEventListener('click', function (ev) { ev.stopPropagation(); openStop(course, p, idx); });
        node.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openStop(course, p, idx); } });
        var mk = new maplibregl.Marker({ element: node, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(map);
        node._pinId = p.id; markers.push(mk);
      });
    }
    function highlightMarker(pinId) {
      markers.forEach(function (m) { var e = m.getElement(); e.classList.toggle('active', e._pinId === pinId); });
      try {
        if (!map.getLayer('focus-ext')) return;
        var c = activeCourse, base = ['get', 'color'];
        if (c && !c.isAll) base = ['case', ['in', ['get', 'sid'], ['literal', c.pins.map(function (q) { return q.id; })]], ['get', 'color'], '#1C2A66'];
        map.setPaintProperty('focus-ext', 'fill-extrusion-color', pinId ? ['case', ['==', ['get', 'sid'], pinId], '#E4ECFF', base] : base);
      } catch (e) {}
    }
    function buildLegend(course) {
      legend.innerHTML = '<div class="ms-legend-row"><span class="ms-legend-dot"></span><span class="ms-legend-txt">' + (course.isAll ? 'All ten focus states' : esc(course.name)) + '</span></div>' +
        '<div class="ms-legend-row ms-legend-route"><span class="ms-legend-txt ms-legend-sub">Height shows category searches a month</span></div>' +
        '<div class="ms-legend-hint">Tap a state to open its data card</div>';
    }
    function openStop(course, p, idx) {
      var ownName = course.isAll ? (p._ownerName || course.name) : course.name;
      var unitsHTML = p.units.map(function (u) {
        return '<li class="ms-unit"><span class="ms-unit-num">' + esc(u.label) + '</span><h4 class="ms-unit-fr">' + esc(u.fr) + '</h4><p class="ms-unit-en">' + esc(u.en) + '</p></li>';
      }).join('');
      photoPop.innerHTML = '<span class="ms-photo-pop-glow" aria-hidden="true"></span>' +
        '<div class="ms-stat"><span class="ms-stat-n">' + esc(p.stat) + '</span><span class="ms-stat-c">' + esc(p.statcap) + '</span><span class="ms-stat-2">' + esc(p.stat2) + ' forecast, all four lanes</span></div>' +
        '<figcaption class="ms-photo-pop-cap"><span class="ms-photo-pop-step">' + esc(ownName) + '</span><span class="ms-photo-pop-city">' + esc(p.city) + '</span></figcaption>';
      photoPop.classList.remove('open'); void photoPop.offsetWidth; photoPop.classList.add('open'); photoPop.setAttribute('aria-hidden', 'false');
      panel.innerHTML = '<button class="ms-panel-close" type="button" aria-label="Close">&times;</button>' +
        '<div class="ms-panel-head"><span class="ms-panel-step">' + esc(ownName) + '</span><h3 class="ms-panel-city">' + esc(p.city) + '</h3><p class="ms-panel-loc">Audience, prices and Google forecast</p></div>' +
        '<ul class="ms-panel-units">' + unitsHTML + '</ul>' +
        '<a class="ms-panel-cta" href="#st-' + esc(p.id) + '">Open the full state card<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
      panel.querySelector('.ms-panel-close').addEventListener('click', closePanel);
      panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); panel.scrollTop = 0;
      highlightMarker(p.id);
      if (ready) {
        var nw = narrow();
        map.easeTo({ center: [p.lng, p.lat], pitch: nw ? 20 : MAP_PITCH, bearing: nw ? 0 : MAP_BEARING, zoom: nw ? 3.6 : Math.max(map.getZoom(), 4.35), duration: 900, offset: nw ? [0, -170] : [-150, 20] });
      }
    }
    function closePanel() {
      panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true');
      photoPop.classList.remove('open'); photoPop.setAttribute('aria-hidden', 'true'); highlightMarker(null);
    }
    stage.addEventListener('click', function (e) { if (e.target === stage) closePanel(); });
    function setJourney(courseId, userInitiated) {
      var course = courseByIdX(courseId); activeCourse = course;
      root.classList.toggle('ms-all-mode', !!course.isAll);
      Array.prototype.forEach.call(tabs.children, function (t) { t.classList.toggle('active', t.dataset.course === courseId); });
      buildLegend(course); closePanel();
      if (!ready) return;
      buildMarkers(course); highlightMarker(null);
      if (autoOpenTimer) { clearTimeout(autoOpenTimer); autoOpenTimer = null; }
      var nw = narrow();
      if (course.isAll) {
        map.fitBounds(US_BOUNDS, { padding: nw ? { top: 30, bottom: 120, left: 14, right: 14 } : { top: 40, bottom: 70, left: 70, right: 70 }, pitch: nw ? 30 : MAP_PITCH, bearing: nw ? 0 : MAP_BEARING, duration: userInitiated ? 1200 : 0 });
        return;
      }
      var b = new maplibregl.LngLatBounds();
      course.pins.forEach(function (p) { b.extend([p.lng, p.lat]); });
      if (course.pins.length === 1) {
        map.easeTo({ center: [course.pins[0].lng, course.pins[0].lat], zoom: nw ? 4.2 : 5.1, pitch: nw ? 20 : MAP_PITCH, bearing: nw ? 0 : MAP_BEARING, duration: userInitiated ? 1200 : 0, offset: nw ? [0, -120] : [-150, 20] });
      } else {
        var mapW = mapEl.offsetWidth || window.innerWidth, mapH = mapEl.offsetHeight || window.innerHeight;
        var pad = nw ? { top: 70, bottom: 150, left: 44, right: 44 } : { top: 120, bottom: 120, left: 120, right: 470 };
        if (pad.left + pad.right > mapW * 0.72) { pad.left = pad.right = Math.max(20, mapW * 0.2); }
        if (pad.top + pad.bottom > mapH * 0.66) { pad.top = pad.bottom = Math.max(20, mapH * 0.2); }
        map.fitBounds(b, { padding: pad, pitch: nw ? 0 : 40, bearing: nw ? 0 : MAP_BEARING, duration: userInitiated ? 1200 : 0, maxZoom: nw ? 4.2 : 5.2 });
      }
      var firstPin = course.pins[0];
      if (firstPin && !nw && userInitiated) { autoOpenTimer = setTimeout(function () { openStop(course, firstPin, 0); }, 1250); }
    }
    return { root: root, map: map, setJourney: setJourney, closePanel: closePanel,
      openStop: function (id) { var c = ALL_COURSE, p = null, idx = 0; c.pins.forEach(function (q, i) { if (q.id === id) { p = q; idx = i; } }); if (p) { if (activeCourse !== c) setJourney(ALL_ID, false); openStop(c, p, idx); } } };
  }
  function boot() { var first = document.querySelector('#mapstr-mount'); if (first) { window.__mapstrInstance = mount(first); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.Mapstr = { mount: mount, data: DATA };
})();
