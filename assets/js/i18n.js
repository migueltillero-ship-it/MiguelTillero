const traducciones = {
    es: {
        "nav.perfil": "Perfil", "nav.servicios": "Servicios", "nav.cursos": "Cursos", "nav.galeria": "Galería", "nav.testimonios": "Testimonios", "nav.ressources": "Recursos", "nav.contacto": "Contacto", "nav.cotizar": "Cotizar / Inscribirse",
        "hero.tagline": "Profesor especialista en la enseñanza del francés como lengua extranjera · FLE · Gestión cultural.",
        "hero.btn.start": "Comenzar clases",
        "hero.btn.contact": "Escribirme",
        "cv.es": "Descargar CV · Español", "cv.fr": "Télécharger CV · Français", "cv.en": "Download CV · English",
        "sec.servicios.eyebrow": "Mis áreas de especialidad", "sec.servicios.title": "Lo que ofrezco",
        "sec.cursos.eyebrow": "Nuestra oferta para aprender francés", "sec.cursos.title": "Cursos y modalidades",
        "sec.galeria.eyebrow": "Momentos y proyectos", "sec.galeria.title": "Galería",
        "sec.testimonios.eyebrow": "Lo que dicen de mí", "sec.testimonios.title": "Testimonios",
        "sec.recursos.eyebrow": "Mediateca abierta", "sec.recursos.title": "Recursos para practicar",
        "sec.contacto.eyebrow": "Hablemos", "sec.contacto.title": "Contáctame"
    },
    fr: {
        "nav.perfil": "Profil", "nav.servicios": "Services", "nav.cursos": "Cours", "nav.galeria": "Galerie", "nav.testimonios": "Témoignages", "nav.ressources": "Ressources", "nav.contacto": "Contact", "nav.cotizar": "S'inscrire",
        "hero.tagline": "Spécialiste de l'enseignement du français langue étrangère · FLE · Direction culturelle.",
        "hero.btn.start": "Commencer les cours",
        "hero.btn.contact": "Me contacter",
        "cv.es": "Télécharger CV · Espagnol", "cv.fr": "Télécharger CV · Français", "cv.en": "Télécharger CV · Anglais",
        "sec.servicios.eyebrow": "Mes domaines d'expertise", "sec.servicios.title": "Domaines d'expertise",
        "sec.cursos.eyebrow": "Notre offre pour apprendre le français", "sec.cursos.title": "Cours et formats",
        "sec.galeria.eyebrow": "Moments et projets", "sec.galeria.title": "Galerie",
        "sec.testimonios.eyebrow": "Ce qu'ils disent", "sec.testimonios.title": "Témoignages",
        "sec.recursos.eyebrow": "Médiathèque ouverte", "sec.recursos.title": "Ressources pour pratiquer",
        "sec.contacto.eyebrow": "Parlons ensemble", "sec.contacto.title": "Me contacter"
    },
    en: {
        "nav.perfil": "Profile", "nav.servicios": "Services", "nav.cursos": "Courses", "nav.galeria": "Gallery", "nav.testimonios": "Testimonials", "nav.ressources": "Resources", "nav.contacto": "Contact", "nav.cotizar": "Enroll / Quote",
        "hero.tagline": "Specialist teacher of French as a foreign language · FLE · Cultural management.",
        "hero.btn.start": "Start classes",
        "hero.btn.contact": "Contact me",
        "cv.es": "Download CV · Spanish", "cv.fr": "Download CV · French", "cv.en": "Download CV · English",
        "sec.servicios.eyebrow": "My areas of expertise", "sec.servicios.title": "What I offer",
        "sec.cursos.eyebrow": "What's on offer for learning French", "sec.cursos.title": "Courses & formats",
        "sec.galeria.eyebrow": "Moments & projects", "sec.galeria.title": "Gallery",
        "sec.testimonios.eyebrow": "What people say about me", "sec.testimonios.title": "Testimonials",
        "sec.recursos.eyebrow": "Open media library", "sec.recursos.title": "Resources to practice",
        "sec.contacto.eyebrow": "Let's talk", "sec.contacto.title": "Get in touch"
    }
};

/* Algunos textos traducidos llevan cursivas o negritas (<em>, <strong>).
   Antes se pintaban como texto y en pantalla aparecía «<em>r</em>» tal
   cual. Ahora se respetan solo esas etiquetas sencillas; cualquier otra
   cosa se muestra como texto, así nadie puede colar código en la página. */
const ETIQUETAS_EN_LINEA = /<\/?(em|strong|b|i|br)\s*\/?>/i;
function conEtiquetasSeguras(texto) {
    return texto
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/&lt;(\/?)(em|strong|b|i|br)\s*\/?&gt;/gi, '<$1$2>');
}

function setLang(lang) {
    localStorage.setItem('preferenciaIdioma_MT', lang);
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(elemento => {
        const clave = elemento.getAttribute('data-i18n');
        if (traducciones[lang] && traducciones[lang][clave]) {
            elemento.innerText = traducciones[lang][clave];
        }
    });
    /* La mayor parte del sitio no usa el diccionario data-i18n de arriba,
       sino pares data-es / data-fr / data-en directamente en cada
       elemento (patrón usado en todas las páginas). Este selector
       aplica esa traducción, que antes se ignoraba por completo. */
    document.querySelectorAll('[data-' + lang + ']').forEach(elemento => {
        const texto = elemento.getAttribute('data-' + lang);
        if (texto === null) return;
        if (elemento.tagName === 'INPUT' || elemento.tagName === 'TEXTAREA') {
            elemento.setAttribute('placeholder', texto);
        } else if (ETIQUETAS_EN_LINEA.test(texto)) {
            elemento.innerHTML = conEtiquetasSeguras(texto);
        } else {
            elemento.textContent = texto;
        }
    });
    document.querySelectorAll('[data-' + lang + '-aria]').forEach(elemento => {
        const texto = elemento.getAttribute('data-' + lang + '-aria');
        if (texto !== null) elemento.setAttribute('aria-label', texto);
    });
    document.querySelectorAll('[data-' + lang + '-placeholder]').forEach(elemento => {
        const texto = elemento.getAttribute('data-' + lang + '-placeholder');
        if (texto !== null) elemento.setAttribute('placeholder', texto);
    });
    document.querySelectorAll('.ctrl-btn, .footer-lb').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.trim().toLowerCase() === lang) { btn.classList.add('active'); }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const idiomaGuardado = localStorage.getItem('preferenciaIdioma_MT') || 'es';
    setLang(idiomaGuardado);
});

/* Marca en el menú superior la pestaña de la página en la que estás.
   Las páginas con ruta propia (data-route) ya lo hacen; esto cubre las demás
   (Inscríbete, Reservar, Reglamento, Pagos, Mi espacio…). */
document.addEventListener('DOMContentLoaded', () => {
    const enlaces = Array.from(document.querySelectorAll('.nav-links a, .mobile-menu a'));
    if (!enlaces.length) return;
    if (document.querySelector('.nav-links a.active')) return;
    const actual = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const coincide = a => {
        const href = a.getAttribute('href') || '';
        if (/^https?:/i.test(href)) return false;
        return href.split('#')[0].toLowerCase() === actual;
    };
    const exacto = enlaces.find(a => coincide(a) && (a.getAttribute('href') || '').includes('#') && location.hash && (a.getAttribute('href') || '').endsWith(location.hash));
    const elegido = exacto
        || enlaces.find(a => coincide(a) && !(a.getAttribute('href') || '').includes('#'))
        || enlaces.find(coincide);
    const enCursos = location.pathname.toLowerCase().indexOf('/cursos/') !== -1;
    const porSeccion = enCursos ? enlaces.find(a => /(^|\/)cursos\.html$/i.test(a.getAttribute('href') || '')) : null;
    const marcar = elegido || porSeccion;
    if (!marcar) return;
    document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
        if (a.getAttribute('href') === marcar.getAttribute('href')) a.classList.add('active');
    });
});
