const copy = {
  en: {
    navServices:'Services',navWork:'Work',navAbout:'About',navContact:'Let’s talk',
    eyebrow:'INDEPENDENT WEB DEVELOPER · CHILE',headline:'I build digital products with <em>interactive</em> experiences.',
    intro:'Custom web applications, 2D/3D configurators and data-driven interfaces — from a focused feature to a complete product.',viewWork:'Explore my work',contactMe:'Discuss a project',location:'Based in Chile · Working worldwide',
    servicesEyebrow:'WHAT I DO',servicesTitle:'Development for ideas that need a custom approach.',servicesAside:'I help turn complex requirements into clear, usable browser-based tools.',
    service1Title:'Web applications',service1Text:'Custom tools, interactive interfaces, dashboards and business workflows.',service2Title:'2D & 3D experiences',service2Text:'Product configurators, 3D viewers, maps and visual simulations.',service3Title:'Data visualization',service3Text:'Interactive charts, geographic views and custom visual components.',service4Title:'AI-powered features',service4Text:'Semantic search, structured-data retrieval and practical AI integrations.',
    workEyebrow:'SELECTED WORK',workTitle:'A few things I’ve built.',workAside:'Interactive demos and selected examples from client and freelance work.',demosTitle:'Live configurator demos',demosNote:'Explore the interface and change the options',
    kitchenTitle:'Modular kitchen',kitchenText:'Configure room dimensions, kitchen layout, modules, fronts, worktops and finishes in 3D.',pergolaTitle:'Pergola designer',pergolaText:'Adjust dimensions, roof type, side panels, materials and lighting. Preview the result in 3D.',wardrobeTitle:'Wardrobe collections',wardrobeText:'Explore eight wardrobe collections, change finishes and hardware, and open doors and drawers.',
    portfolioTitle:'Selected client work',portfolioNote:'Examples of different product types and technical challenges',pageratorText:'A SaaS platform for collecting reviews and turning them into presentations and social content, including a full interactive editor built with Konva.js.',cairsplanText:'A specialized 2D planning application for eye surgeons, designed to support precise visual workflows.',tableauText:'A Three.js globe with selectable geographic regions connected to Tableau dashboard filters.',solarText:'A solar-planning experience using Google 3D Maps, with custom shader adjustments for shadows and visual details.',catalogueText:'A plant catalogue with natural-language search, structured product data and PostgreSQL-backed retrieval.',engineeringText:'Web-based services for specialized calculations and technical workflows, focused on making complex inputs easier to work with.',
    aboutEyebrow:'ABOUT',aboutTitle:'A hands-on developer for interactive, data-rich products.',aboutText:'I’m Alexander, an independent web developer with 6+ years of experience building web services and visual applications. My work combines front-end engineering, interactive 2D/3D graphics and practical integrations. I can develop a focused feature, extend an existing product or build a custom application around your workflow.',
    contactEyebrow:'HAVE A PROJECT IN MIND?',contactTitle:'Let’s make something useful.',contactText:'Tell me about the product, problem or feature you want to build.',footerText:'Independent web developer · Available for remote projects'
  },
  es: {
    navServices:'Servicios',navWork:'Proyectos',navAbout:'Sobre mí',navContact:'Hablemos',
    eyebrow:'DESARROLLADOR WEB INDEPENDIENTE · CHILE',headline:'Creo productos digitales con experiencias <em>interactivas</em>.',
    intro:'Aplicaciones web a medida, configuradores 2D/3D e interfaces basadas en datos: desde una función concreta hasta un producto completo.',viewWork:'Ver proyectos',contactMe:'Hablemos de tu proyecto',location:'En Chile · Trabajo con clientes de todo el mundo',
    servicesEyebrow:'QUÉ HAGO',servicesTitle:'Desarrollo para ideas que necesitan un enfoque a medida.',servicesAside:'Convierto requisitos complejos en herramientas web claras y fáciles de usar.',
    service1Title:'Aplicaciones web',service1Text:'Herramientas a medida, interfaces interactivas, paneles y flujos de trabajo.',service2Title:'Experiencias 2D y 3D',service2Text:'Configuradores de productos, visores 3D, mapas y simulaciones visuales.',service3Title:'Visualización de datos',service3Text:'Gráficos interactivos, vistas geográficas y componentes visuales personalizados.',service4Title:'Funciones con IA',service4Text:'Búsqueda semántica, recuperación de datos e integraciones prácticas de IA.',
    workEyebrow:'PROYECTOS DESTACADOS',workTitle:'Algunos proyectos que he desarrollado.',workAside:'Demos interactivas y ejemplos seleccionados de trabajos para clientes.',demosTitle:'Demos de configuradores',demosNote:'Explora la interfaz y cambia las opciones',
    kitchenTitle:'Cocina modular',kitchenText:'Configura las dimensiones, distribución, módulos, frentes, encimeras y acabados en 3D.',pergolaTitle:'Diseñador de pérgolas',pergolaText:'Ajusta dimensiones, techo, paneles laterales, materiales e iluminación. Visualiza el resultado en 3D.',wardrobeTitle:'Colecciones de armarios',wardrobeText:'Explora ocho colecciones, cambia acabados y herrajes, y abre puertas y cajones.',
    portfolioTitle:'Trabajos seleccionados',portfolioNote:'Ejemplos de productos y desafíos técnicos diferentes',pageratorText:'Plataforma SaaS para recopilar reseñas y convertirlas en presentaciones y contenido para redes, con un editor interactivo desarrollado con Konva.js.',cairsplanText:'Aplicación especializada de planificación 2D para cirujanos oftalmológicos, diseñada para flujos visuales precisos.',tableauText:'Globo 3D desarrollado con Three.js, con regiones seleccionables conectadas a filtros de paneles Tableau.',solarText:'Experiencia de planificación solar con Google 3D Maps y ajustes de shaders para sombras y detalles visuales.',catalogueText:'Catálogo de plantas con búsqueda en lenguaje natural, datos estructurados y consultas respaldadas por PostgreSQL.',engineeringText:'Servicios web para cálculos especializados y flujos técnicos, con interfaces que facilitan el trabajo con datos complejos.',
    aboutEyebrow:'SOBRE MÍ',aboutTitle:'Desarrollador práctico para productos interactivos y basados en datos.',aboutText:'Soy Alexander, desarrollador web independiente con más de 6 años de experiencia creando servicios web y aplicaciones visuales. Combino desarrollo frontend, gráficos interactivos 2D/3D e integraciones prácticas. Puedo desarrollar una función concreta, ampliar un producto existente o crear una aplicación a medida para tu flujo de trabajo.',
    contactEyebrow:'¿TIENES UN PROYECTO EN MENTE?',contactTitle:'Construyamos algo útil.',contactText:'Cuéntame sobre el producto, problema o función que quieres desarrollar.',footerText:'Desarrollador web independiente · Disponible para proyectos remotos'
  }
};
let language='en';
const switcher=document.getElementById('langSwitch');
function setLanguage(next){language=next;document.documentElement.lang=next;document.querySelectorAll('[data-i18n]').forEach(el=>{const value=copy[next][el.dataset.i18n];if(value)el.innerHTML=value;});switcher.textContent=next==='en'?'ES':'EN';}
switcher.addEventListener('click',()=>setLanguage(language==='en'?'es':'en'));
document.getElementById('year').textContent=new Date().getFullYear();

// reveal on scroll, active link, progress bar, mobile menu, card tilt
const reveal = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { threshold: .12 });
document.querySelectorAll('.section-top,.service-card,.demo-card,.case-card,.about-content,.about-aside,.contact-inner,.subsection-heading')
  .forEach(el => { el.classList.add('reveal'); el.style.transitionDelay = `${[...el.parentNode.children].indexOf(el) % 3 * 70}ms`; reveal.observe(el); });

const menu = document.getElementById('menu'), nav = document.getElementById('nav');
const setMenu = open => { menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', () => setMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

const links = [...nav.querySelectorAll('a')];
function onScroll() {
  document.documentElement.style.setProperty('--progress', scrollY / Math.max(1, document.body.scrollHeight - innerHeight));
  const current = links.filter(a => document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * .4).pop();
  links.forEach(a => a.classList.toggle('active', a === current));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
  document.querySelectorAll('.demo-card,.service-card,.case-card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${x * 100}%`); card.style.setProperty('--my', `${y * 100}%`);
      card.style.setProperty('--rx', `${(.5 - y) * 5}deg`); card.style.setProperty('--ry', `${(x - .5) * 5}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  });
}
