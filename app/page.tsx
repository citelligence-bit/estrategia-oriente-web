import RegisterForm from "@/components/RegisterForm";
import Countdown from "@/components/Countdown";
import PriceBadge from "@/components/PriceBadge";
import { EVENT } from "@/lib/event";

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const EJES = [
  {
    n: "EJE 01", tone: "#0A9BE8", title: "Turismo inteligente",
    claim: "IA para transformar destinos, experiencias y negocios turísticos.",
    chips: ["Destinos inteligentes", "Hoteles, restaurantes y agencias", "Experiencias personalizadas", "Marketing predictivo", "Asistentes y agentes de IA", "Analítica de destinos", "Reservas, ocupación e ingresos"],
    glyph: <><path d="M6 38l12-20 8 12 5-7 11 15z" /><circle cx="35" cy="12" r="4" /><circle cx="18" cy="18" r="1.6" fill="currentColor" /><circle cx="31" cy="23" r="1.6" fill="currentColor" /></>,
  },
  {
    n: "EJE 02", tone: "#1E3BFF", title: "Aeropuerto y zona franca",
    claim: "IA para la conectividad global, la logística y la competitividad.",
    chips: ["Aeropuertos inteligentes", "Operaciones aeroportuarias", "Mantenimiento predictivo", "Logística y gestión de carga", "Procesos aduaneros automatizados", "Zonas francas inteligentes", "Cadena de suministro", "Seguridad operacional"],
    glyph: <><path d="M4 28l40-12-4 8-14 4-8 12h-5l4-10-9 2-4 4H2z" /><circle cx="40" cy="38" r="1.6" fill="currentColor" /><circle cx="32" cy="38" r="1.6" fill="currentColor" /><circle cx="24" cy="44" r="1.6" fill="currentColor" /></>,
  },
  {
    n: "EJE 03", tone: "#C23CFF", title: "Salud y bienestar",
    claim: "IA para mejorar la atención, la prevención y la calidad de vida.",
    chips: ["Atención en salud", "Diagnóstico asistido", "Medicina preventiva y predictiva", "Gestión de instituciones", "Telemedicina y monitoreo", "Bienestar físico y mental", "Servicios personalizados", "Ética y datos clínicos"],
    glyph: <><path d="M4 26h9l4-10 6 20 5-14 3 4h13" /><circle cx="24" cy="24" r="20" opacity=".35" /></>,
  },
  {
    n: "EJE 04", tone: "#5AB8FF", title: "Educación y talento",
    claim: "IA para transformar cómo enseñamos, aprendemos y formamos el talento del territorio.",
    chips: ["Aprendizaje personalizado", "Docentes que enseñan con IA", "Tutores y asistentes de estudio", "Formación para el trabajo", "Nuevas habilidades digitales", "Alfabetización en IA", "Educación en línea", "Gestión académica", "Ética y uso responsable en el aula"],
    glyph: <><path d="M4 18L24 8l20 10-20 10z" /><path d="M12 22v10c0 3 6 6 12 6s12-3 12-6V22" /><path d="M44 18v12" /><circle cx="44" cy="32" r="1.6" fill="currentColor" /></>,
  },
];

const TICKER = ["Congreso", "Charlas", "Innovación", "Conexiones", "Rionegro · Antioquia", "26 · 05 · 2027"];

export default function Home() {
  return (
    <div id="site">
      <nav className="nav" aria-label="Principal">
        <div className="wrap">
          <a className="logo" href="#inicio" aria-label="Estrateg.IA Oriente, inicio"><img src="/logo.png" alt="estrateg.ia Oriente" /></a>
          <ul>
            <li><a href="#proposito">Propósito</a></li>
            <li><a href="#ejes">Ejes</a></li>
            <li><a href="#agenda">Agenda</a></li>
            <li><a href="#entradas">Entradas</a></li>
            <li><a href="#patrocinios">Patrocinios</a></li>
          </ul>
          <a className="btn btn-primary" href="#entradas">Comprar entrada</a>
        </div>
      </nav>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track wide">
          {[0, 1].map((k) => (
            <span key={k}>{TICKER.map((w) => <span key={w}>{w} <img src="/iso.png" alt="" /></span>)}</span>
          ))}
        </div>
      </div>

      <header className="hero" id="inicio">
        <div className="wrap">
          <div className="hero-copy">
            <img className="hero-logo" src="/logo.png" alt="estrateg.ia Oriente" />
            <h1>Cómo la <b className="hl">IA</b> impulsa el presente y <b className="hl">transforma</b> el futuro</h1>
            <p className="sub">{EVENT.longName}. Conectando inteligencia, tecnología y oportunidades para transformar el territorio.</p>
            <dl className="meta">
              <div><dt>Fecha</dt><dd>Miércoles 26 de mayo, 2027</dd></div>
              <div><dt>Sede</dt><dd>Auditorio CCO · Rionegro</dd></div>
              <div><dt>Jornada</dt><dd>7:30 a. m. a 5:30 p. m.</dd></div>
              <div><dt>Cupos</dt><dd>{EVENT.capacity.total}</dd></div>
            </dl>
            <div className="cta-row">
              <a className="btn btn-primary" href="#entradas">Comprar entrada <Arrow /></a>
              <a className="btn btn-ghost" href="#agenda">Ver la agenda</a>
            </div>
            <Countdown />
          </div>
          <div className="arch" aria-hidden="true">
            <div className="face" style={{ backgroundImage: "url(/head.jpg)" }} />
            <span className="q q1" /><span className="q q2" /><span className="q q3" /><span className="q q4" />
            <div className="tag t1"><b>Charlas</b> de expertos<br /><b>Emprendimientos</b> innovadores</div>
            <div className="tag t2"><b>Networking</b> estratégico<br /><b>Exposiciones</b> tecnológicas</div>
            <span className="badge b1"><img src="/iso.png" alt="" /></span>
            <span className="badge b2"><img src="/iso.png" alt="" /></span>
          </div>
        </div>
      </header>

      <section className="block" id="proposito">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="wide">Propósito estratégico</span><h2>Un espacio para <span className="hl">aplicar</span> la IA en el Oriente Antioqueño</h2></div>
            <p className="lead">Conocimiento, conexión y transferencia de experiencias sobre el desarrollo y la aplicación de la Inteligencia Artificial en los sectores estratégicos de la subregión, para impulsar innovación, formación de talento, competitividad y desarrollo territorial.</p>
          </div>
          <div className="obj-wrap">
            <ol className="objectives">
              {[
                "Acercar a empresarios, educadores, instituciones y emprendedores a las tendencias y oportunidades de la IA.",
                "Presentar aplicaciones reales de IA en los cuatro sectores priorizados.",
                "Formar el talento del territorio en el uso práctico y responsable de la IA.",
                "Conectar expertos internacionales, nacionales y regionales con empresas, colegios y universidades.",
                "Promover alianzas para impulsar proyectos de transformación tecnológica en la subregión.",
              ].map((t, i) => (
                <li key={i}><span className="n">0{i + 1}</span><p>{t}</p></li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="block" id="ejes">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="wide">Cuatro ejes estratégicos</span><h2>Una sola pregunta, <span className="hl">cuatro</span> sectores</h2></div>
            <p className="lead">¿Qué problema podemos resolver y qué oportunidad podemos crear mediante la Inteligencia Artificial? Cada eje responde desde su propio sector.</p>
          </div>
          <div className="ejes">
            {EJES.map((e) => (
              <article className="eje" key={e.n} style={{ ["--tone" as string]: e.tone }}>
                <div className="top">
                  <span className="num">{e.n}</span>
                  <svg className="glyph" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{e.glyph}</svg>
                </div>
                <h3>{e.title}</h3>
                <p className="claim">{e.claim}</p>
                <ul className="chips">{e.chips.map((c) => <li key={c}>{c}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="block" id="responsable">
        <div className="wrap trans">
          <div>
            <span className="wide">Hilo conductor</span>
            <h2 style={{ marginTop: "1.2rem" }}>IA <span className="hl">responsable</span> y aplicada</h2>
            <p className="lead" style={{ marginTop: "1.4rem" }}>Un eje transversal que atraviesa los cuatro sectores. No queremos que salgas solo motivado por la tecnología: queremos que salgas sabiendo qué hacer con ella.</p>
            <ul className="chips">
              {["Protección de datos y privacidad", "Ética de los algoritmos", "Ciberseguridad", "Talento y nuevas competencias", "Gobernanza de IA", "Retorno de inversión y sostenibilidad"].map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <div className="qs">
            <div><b>Qué</b><span>implementar en tu organización</span></div>
            <div><b>Cómo</b><span>hacerlo, paso a paso y con casos reales</span></div>
            <div><b>Cuánto</b><span>puede costar una solución de IA</span></div>
            <div><b>Qué resultados</b><span>puedes esperar y cómo medirlos</span></div>
          </div>
        </div>
      </section>

      <section className="block" id="experiencia">
        <span id="agenda" style={{ position: "relative", top: -80 }} />
        <div className="wrap">
          <div className="sec-head">
            <div><span className="wide">La experiencia</span><h2>Una jornada, <span className="hl">una narrativa</span></h2></div>
            <p className="lead">Ocho a nueve horas que conectan las conferencias magistrales con las aplicaciones sectoriales, con expertos internacionales, nacionales y regionales.</p>
          </div>
          <div className="exp">
            <article><span className="k"><b>Charlas</b>de expertos</span><p>Conferencias magistrales y paneles sectoriales con casos de IA aplicada.</p></article>
            <article><span className="k"><b>Emprendimientos</b>innovadores</span><p>Startups y proyectos de la región que ya resuelven problemas con IA.</p></article>
            <article><span className="k"><b>Networking</b>estratégico</span><p>Encuentros entre empresarios, educadores, expertos, instituciones y emprendedores.</p></article>
            <article><span className="k"><b>Exposiciones</b>tecnológicas</span><p>Soluciones de IA demostradas en vivo, listas para probar.</p></article>
          </div>
          <div className="results">
            <span className="wide">Lo que deja<br />el evento</span>
            <ul>
              <li><b>Agenda de oportunidades</b>Necesidades y oportunidades de IA identificadas por sector.</li>
              <li><b>Data del evento</b>Analítica del recorrido de los asistentes por charlas y exposiciones.</li>
              <li><b>Conexiones</b>Relacionamiento entre empresas, colegios, universidades, expertos e instituciones.</li>
              <li><b>Memoria de conocimiento</b>Conclusiones, experiencias y recomendaciones documentadas.</li>
            </ul>
          </div>
          <p className="sub-h">Agenda tentativa · miércoles 26 de mayo</p>
          <ol className="agenda" style={{ marginTop: 0 }}>
            {EVENT.agenda.map((a) => (
              <li key={a.t}><time>{a.t}</time><div className={a.brk ? "brk" : undefined}><b>{a.title}</b>{a.sub && <span>{a.sub}</span>}</div></li>
            ))}
          </ol>
          <p className="agenda-note">Agenda sujeta a cambios. Durante toda la jornada hay estaciones de catering para picar; no hay almuerzo servido.</p>
          <p className="sub-h">Conferencistas</p>
          <div className="spk">
            {["Internacional", "Internacional", "Nacional", "Nacional", "Regional"].map((k, i) => (
              <article key={i}><img src="/iso.png" alt="" /><span>{k}</span><b>Por anunciar</b></article>
            ))}
          </div>
          <p className="agenda-note">2 expertos internacionales, 4 nacionales y 4 regionales. Pronto anunciaremos sus nombres.</p>
        </div>
      </section>

      <section className="block" id="entradas">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="wide">Entradas</span><h2>Elige tu <span className="hl">acceso</span></h2></div>
            <p className="lead">{EVENT.capacity.total} cupos en total. Cada entrada es personal e incluye tu pase con QR, acceso a todas las charlas, exposiciones y estaciones de catering.</p>
          </div>
          <div className="tix">
            <article>
              <PriceBadge phase="pre" />
              <span className="tt">General · Preventa</span>
              <div className="price">$120.000 <small>COP</small></div>
              <p className="when">Enero a marzo de 2027</p>
              <ul><li>Acceso a toda la jornada</li><li>Conferencias, paneles y exposiciones</li><li>Estaciones de catering</li><li>Escarapela del evento</li></ul>
              <a className="btn btn-primary" href="#registro" data-pick="general">Comprar en preventa</a>
            </article>
            <article>
              <PriceBadge phase="gen" />
              <span className="tt">General</span>
              <div className="price">$150.000 <small>COP</small></div>
              <p className="when">Abril y mayo de 2027</p>
              <ul><li>Acceso a toda la jornada</li><li>Conferencias, paneles y exposiciones</li><li>Estaciones de catering</li><li>Escarapela del evento</li></ul>
              <a className="btn btn-ghost" href="#registro" data-pick="general">Comprar general</a>
            </article>
            <article className="vip">
              <span className="badge-now">Solo {EVENT.capacity.vip} cupos</span>
              <span className="tt">VIP</span>
              <div className="price">$260.000 <small>COP</small></div>
              <p className="when">Disponible hasta agotar cupos</p>
              <ul><li>Todo lo de la entrada general</li><li>Ubicación preferencial en el auditorio</li><li>Sala VIP y networking con conferencistas</li><li>Catering VIP</li></ul>
              <a className="btn btn-primary" href="#registro" data-pick="vip" style={{ background: "var(--glow)", boxShadow: "0 10px 40px -10px rgba(194,60,255,.9)" }}>Comprar VIP</a>
            </article>
          </div>
          <div className="tix-foot"><span>¿Tienes un código de cortesía? Úsalo al inscribirte.</span><span>Grupos y empresas: escríbenos para compras corporativas.</span></div>
        </div>
      </section>

      <section className="block" id="patrocinios">
        <div className="wrap">
          <div className="sec-head">
            <div><span className="wide">Patrocinadores y aliados</span><h2>Marcas que <span className="hl">conectan</span> el territorio</h2></div>
            <p className="lead">Cuatro formas de vincularse a Estrateg.IA Oriente, con aportes en efectivo o en especie. Pide la carta de patrocinio con niveles y contraprestaciones.</p>
          </div>
          <div className="tiers">
            <article><span className="lvl">Presentado por</span><h3>Patrocinador Principal</h3><p>Marca que presenta la conferencia: backing, pantalla y escenario, redes y web.</p><div className="slots"><div className="slot">Tu marca aquí</div></div></article>
            <article><span className="lvl">Por categoría</span><h3>Patrocinador Oficial</h3><p>Dueño de una experiencia: souvenirs, sala VIP, catering, escarapelas, streaming o un eje.</p><div className="slots"><div className="slot">Disponible</div><div className="slot">Disponible</div></div></article>
            <article><span className="lvl">Respaldo empresarial</span><h3>Aliado de la Estrategia</h3><p>Empresas que respaldan la transformación del Oriente con IA.</p><div className="slots"><div className="slot">Disponible</div><div className="slot">Disponible</div></div></article>
            <article><span className="lvl">Sector público</span><h3>Aliado Institucional</h3><p>Gobierno y entidades públicas que impulsan la agenda de IA del territorio.</p><div className="slots"><div className="slot">Disponible</div><div className="slot">Disponible</div></div></article>
          </div>
          <div className="spons-cta">
            <div><b>¿Tu organización quiere estar aquí?</b><p>Escríbenos a <span className="mail-txt">{EVENT.sponsorEmail}</span> y te enviamos la carta de patrocinio.</p></div>
            <div className="dl-row">
              <a className="btn btn-primary" href="/portafolio-estrategia-oriente.pdf" target="_blank" rel="noopener">Ver portafolio</a>
              <a className="btn btn-ghost" href={`mailto:${EVENT.sponsorEmail}?subject=Patrocinio%20Estrateg.IA%20Oriente`}>Escribir</a>
            </div>
          </div>
          <p className="sub-h">Sectores que convocamos</p>
          <div className="allies-wrap">
            <table className="allies">
              <thead><tr><th scope="col">Sector</th><th scope="col">Organizaciones que convocamos</th></tr></thead>
              <tbody>
                <tr><td>Turismo</td><td>Cajas de compensación, hoteles, operadores turísticos, gremios y entidades de promoción turística</td></tr>
                <tr><td>Aeropuerto y zona franca</td><td>Aeropuertos, operadores logísticos, empresas de carga, zonas francas y agencias de aduanas</td></tr>
                <tr><td>Salud y bienestar</td><td>Hospitales, clínicas, universidades, EPS, IPS y empresas de tecnología en salud</td></tr>
                <tr><td>Educación y talento</td><td>Universidades, colegios, SENA, plataformas de educación en línea, secretarías de educación y cajas de compensación</td></tr>
                <tr><td>Transversal</td><td>Alcaldías, Gobernación, entidades de CTeI y organizaciones de cooperación internacional</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="block reg" id="registro">
        <div className="wrap reg-grid">
          <aside className="reg-aside">
            <span className="wide">Inscripción y compra</span>
            <h2>Asegura tu <span className="hl">cupo</span></h2>
            <p className="lead">La entrada es personal. Al confirmar tu pago (o tu cortesía) recibes un código único y un QR en tu correo: es tu pase de ingreso el 26 de mayo.</p>
            <ol className="steps">
              <li><b>Completa el formulario</b>Tus datos, tu tipo de entrada y el eje que más te interesa.</li>
              <li><b>Paga en línea</b>Tarjeta, PSE o Nequi con Wompi. Con código de cortesía no pagas.</li>
              <li><b>Recibe tu pase</b>Un correo con tu código y tu QR personal.</li>
              <li><b>Llega y escanea</b>En la entrada validamos tu QR en segundos.</li>
            </ol>
          </aside>
          <RegisterForm />
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "1rem" }}>
            <img src="/logo.png" alt="estrateg.ia Oriente" />
            <p>{EVENT.longName} · {EVENT.venue} · 26 de mayo de 2027</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
