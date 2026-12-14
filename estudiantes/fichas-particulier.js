/* ═══════════════════════════════════════════════════════════════════════
   FICHAS PROPIAS DEL ESPACIO DE BASES DE LAS CLASES PARTICULARES
   Solo las carga estudiantes/espace-bases-exercices.html, después de
   fichas-bases.js. Van aparte a propósito: fichas-bases.js lo comparten
   A1, A2.1 y B2, y en A2.1 cuenta para la nota; una ficha nueva ahí
   cambiaría el recorrido y las notas de esos grupos.
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
const RN = { tipo: 'bases', ciclo: window.MT_CICLO_ACTUAL || '' };
const TBL = 'style="width:100%;border-collapse:collapse;margin:.6rem 0"';

const SERPENT_ABEILLE = Object.assign({}, RN, {
  id: 'rn-10', arte: 'img/sifflantes-portada.svg', fecha: 'Les bases · Siffle le serpent, une abeille se pose',
  titulo: 'Le serpent et l’abeille : [s] et [z]',
  resumen: 'La S que silba como la serpiente [s] y la que zumba como la abeja [z]: cómo se hacen, cómo se escriben y cuándo la s suena z.',
  intro: 'Es lo que vimos en clase con los dos poemas. En español solo tenemos la serpiente; la abeja hay que '
       + 'aprenderla, y cambia palabras enteras: «poisson» es un pez, «poison» es un veneno. '
       + 'Para oírlo todo con calma, abre «Les sons nasaux, sifflants et vibrants» en tu menú.',
  secciones: [
    { titulo: '1. Le serpent et l’abeille',
      sous: 'La misma boca; solo cambia la garganta.',
      rappels: [
        { titulo: 'Un seul geste, deux sons',
          html: `<div style="display:flex;gap:1.2rem;align-items:center;justify-content:center;flex-wrap:wrap;margin:.2rem 0 .8rem">
            <figure style="margin:0;text-align:center"><img src="img/serpent.svg" alt="Serpiente que silba" style="width:220px;max-width:100%;height:auto"><figcaption style="font-size:.85rem"><b>[s]</b> le serpent siffle</figcaption></figure>
            <figure style="margin:0;text-align:center"><img src="img/abeille.svg" alt="Abeja que zumba" style="width:180px;max-width:100%;height:auto"><figcaption style="font-size:.85rem"><b>[z]</b> l’abeille bourdonne</figcaption></figure>
          </div>
          <p>Los dos sonidos se hacen <b>igual con la boca</b>: los dientes casi cerrados, la punta de la lengua
          detrás de los dientes de abajo y el aire saliendo por el centro.</p>
          <table ${TBL}>
            <tr><th style="text-align:left;padding:.3rem">Sonido</th><th style="text-align:left;padding:.3rem">Cómo suena</th><th style="text-align:left;padding:.3rem">Ejemplos</th></tr>
            <tr><td style="padding:.3rem"><b>[s]</b> 🐍</td><td>Solo aire: la serpiente que silba <i>sssss</i>. La garganta no vibra.</td><td>serpent, danse, cigale</td></tr>
            <tr><td style="padding:.3rem"><b>[z]</b> 🐝</td><td>El mismo aire, con la voz: la abeja que zumba <i>zzzzz</i>. La garganta vibra.</td><td>rose, zéro, maison</td></tr>
          </table>
          <div class="ex"><b>La prueba de la mano:</b> pon los dedos en la garganta y di <i>sssss</i>, luego <i>zzzzz</i>
          sin mover la boca. Con la abeja sientes el zumbido; con la serpiente, nada.</div>
          <div class="piege"><b>El error típico:</b> en español la <b>s</b> siempre silba, así que tendemos a decir
          <i>rose</i> como «ross». Si la s está entre dos vocales, deja que la garganta zumbe.</div>` },
        { titulo: 'Les deux poèmes de la classe',
          html: `<p><b>Siffle le serpent</b> 🐍 — todo en [s]:</p>
          <div class="ex"><i>Le <b>s</b>erpent qui dan<b>s</b>e, dan<b>s</b>e et <b>s</b>e balan<b>c</b>e, au <b>s</b>on des <b>c</b>ymbales,
          <b>s</b>ur un air de val<b>s</b>e que jouent les <b>c</b>igales.</i></div>
          <p><b>Une abeille se pose</b> 🐝 — la abeja aparece en cada s entre vocales:</p>
          <div class="ex"><i>Une abeille se po<b>s</b>e sur une belle ro<b>s</b>e et vient l’arro<b>ss</b>er. Laquelle ? La ro<b>s</b>ée !</i></div>
          <div class="piege"><b>Fíjate:</b> <i>pose, rose, rosée</i> llevan [z], pero <i>arroser</i>, con <b>ss</b>,
          vuelve a la serpiente. Y <i>danse, valse, balance</i> silban: la s va después de una consonante.</div>` }
      ],
      ejercicios: [0, 1]
    },
    { titulo: '2. Comment s’écrivent-ils ?',
      sous: 'La regla que te dice cuándo la s es abeja.',
      rappels: [
        { titulo: 'La règle de la S',
          html: `<table ${TBL}>
            <tr><th style="text-align:left;padding:.3rem">Se oye</th><th style="text-align:left;padding:.3rem">Se escribe</th><th style="text-align:left;padding:.3rem">Ejemplos</th></tr>
            <tr><td style="padding:.3rem">[s] 🐍</td><td><b>s</b> al principio o después de consonante</td><td>sac, serpent, danse, penser</td></tr>
            <tr><td style="padding:.3rem">[s] 🐍</td><td><b>ss</b> entre vocales</td><td>poisson, dessert, arroser</td></tr>
            <tr><td style="padding:.3rem">[s] 🐍</td><td><b>c</b> + e, i, y · <b>ç</b> · <b>sc</b> · <b>t</b> + ion</td><td>cigale, cymbales, garçon, piscine, attention</td></tr>
            <tr><td style="padding:.3rem">[z] 🐝</td><td><b>s</b> sola entre dos vocales</td><td>rose, maison, cousin, désert</td></tr>
            <tr><td style="padding:.3rem">[z] 🐝</td><td><b>z</b> · <b>x</b> en <i>deuxième, sixième, dixième</i></td><td>zéro, douze, deuxième</td></tr>
          </table>
          <div class="ex"><b>Una s entre vocales = abeja. Dos s = serpiente.</b> Por eso <i>poison</i> [pwazɔ̃] (veneno)
          y <i>poisson</i> [pwasɔ̃] (pez) son palabras distintas.</div>` },
        { titulo: 'La liaison : la S qui se réveille',
          html: `<p>La s final casi nunca se oye: <i>les</i> [le], <i>nous</i> [nu]. Pero si la palabra siguiente empieza
          por vocal, se une a ella y <b>suena [z]</b>, como una abeja que despierta:</p>
          <div class="ex"><i>les‿amis</i> [lezami] · <i>nous‿avons</i> [nuzavɔ̃] · <i>deux‿enfants</i> [døzɑ̃fɑ̃] · <i>ils‿ont</i> [ilzɔ̃]</div>
          <div class="piege"><b>Ojo con este par:</b> <i>ils sont</i> [ilsɔ̃] (ellos son) frente a <i>ils‿ont</i> [ilzɔ̃]
          (ellos tienen). Solo la abeja los distingue.</div>` }
      ],
      ejercicios: [2, 3]
    },
    { titulo: '3. À toi de jouer',
      sous: 'Escuchar y escribir lo que ya sabes distinguir.',
      rappels: [],
      ejercicios: [4]
    }
  ],
  ejercicios: [
    /* 0 */ { t:'tri', etiqueta:'Serpent ou abeille ?',
      consigne:'Dis chaque mot à voix haute, la main sur la gorge. Serpent [s] ou abeille [z] ?',
      cols: ['🐍 [s] serpent', '🐝 [z] abeille'],
      items: [
        ['serpent', 0], ['poisson', 0], ['cigale', 0], ['garçon', 0], ['danse', 0], ['piscine', 0],
        ['rose', 1], ['maison', 1], ['zéro', 1], ['douze', 1], ['cousin', 1], ['deuxième', 1]
      ] },
    /* 1 */ { t:'qcm', etiqueta:'Un son, un sens',
      consigne:'Le serpent ou l’abeille change le sens du mot. Choisis le bon.',
      q: [
        { enonce:'Un pez que nada en el mar :', o:['un poisson', 'un poison'], r:0, note:'<i>ss</i> = [s]: <i>poisson</i>. Con una sola s, <i>poison</i> [pwazɔ̃] es veneno.' },
        { enonce:'El postre después de la comida :', o:['le dessert', 'le désert'], r:0, note:'<i>Dessert</i> [desɛʁ] con serpiente; <i>désert</i> [dezɛʁ], el desierto, con abeja.' },
        { enonce:'El hijo de tu tío :', o:['mon coussin', 'mon cousin'], r:1, note:'<i>Cousin</i> [kuzɛ̃] lleva abeja; <i>coussin</i> [kusɛ̃], con ss, es un cojín.' },
        { enonce:'« Ellos tienen dos hijos » :', o:['Ils sont deux enfants.', 'Ils ont deux enfants.'], r:1, note:'<i>Ils‿ont</i> [ilzɔ̃], con la liaison en [z], es «tienen»; <i>ils sont</i> [ilsɔ̃] es «son».' },
        { enonce:'En « une abeille se pose sur une rose », ¿cuántas veces suena [z] ?', o:['una', 'dos'], r:1, note:'<i>Pose</i> y <i>rose</i>: la s está entre dos vocales.' }
      ] },
    /* 2 */ { t:'trous', etiqueta:'S ou SS ?',
      consigne:'Écris s ou ss.',
      sous:'Una s entre vocales suena abeja; dos s, serpiente. La pista en español te dice qué palabra es.',
      q: [
        { enonce:'Le poi___on nage dans la mer. (pez)', r:['ss'], taille:4 },
        { enonce:'Attention, c’est du poi___on ! (veneno)', r:['s'], taille:4 },
        { enonce:'Une belle ro___e rouge.', r:['s'], taille:4 },
        { enonce:'Le de___ert au chocolat. (postre)', r:['ss'], taille:4 },
        { enonce:'Ma cou___ine Marie habite à Paris.', r:['s'], taille:4 },
        { enonce:'Il faut arro___er les fleurs.', r:['ss'], taille:4 }
      ] },
    /* 3 */ { t:'qcm', etiqueta:'La liaison',
      consigne:'¿Se oye la abeja [z] entre las dos palabras?',
      q: [
        { enonce:'les amis', o:['sí, [lezami]', 'no, [le ami]'], r:0 },
        { enonce:'les livres', o:['sí', 'no: livres empieza por consonante'], r:1 },
        { enonce:'nous avons', o:['sí, [nuzavɔ̃]', 'no'], r:0 },
        { enonce:'deux enfants', o:['sí, [døzɑ̃fɑ̃]', 'no'], r:0, note:'La x final también despierta como [z] en la liaison.' },
        { enonce:'ils sont', o:['sí', 'no: es una s inicial, serpiente'], r:1 }
      ] },
    /* 4 */ { t:'dictee', etiqueta:'Dictée',
      consigne:'Écoute et écris.',
      sous:'Los dos poemas de la clase y dos frases con los pares que cambian de sentido.',
      q: [
        { texte:'Le serpent qui danse se balance.' },
        { texte:'Une abeille se pose sur une rose.' },
        { texte:'Mon cousin mange du poisson.' },
        { texte:'Nous avons un dessert au chocolat.' }
      ] }
  ]
});

/* Justo después de las nasales (rn-2), que es donde va en el Módulo 1. */
const i = FICHAS.findIndex(f => f.id === 'rn-2');
FICHAS.splice(i >= 0 ? i + 1 : FICHAS.length, 0, SERPENT_ABEILLE);
})();
