import { useEffect, useState } from "react";
import { isoSlides } from "./cinematic/data";
import "./Methods.css";

const groups = [
  {
    id: "data-foundations",
    title: "Data foundations",
    topics: [
      { id: "archive", title: "Satellite archive", scene: "follow-smoke" },
      { id: "light", title: "Light through smoke", scene: "light-lab" },
    ],
  },
  {
    id: "sunlight-and-energy",
    title: "Sunlight and energy",
    topics: [
      { id: "station", title: "Penn State measurements", scene: "measurement" },
      { id: "grid", title: "Solar generation", scene: "solar" },
    ],
  },
  {
    id: "agriculture-methods",
    title: "Agriculture",
    topics: [
      { id: "canopy", title: "Light in the canopy", scene: "canopy" },
      {
        id: "crop-explorer",
        title: "Pollination and crop stages",
        scene: "reproduction",
      },
    ],
  },
  {
    id: "exposure-methods",
    title: "Exposure and limitations",
    topics: [
      {
        id: "ground-reports",
        title: "Ground readings and community impacts",
        scene: "ground-air",
      },
      { id: "limits", title: "Limits of the comparison", scene: "measurement" },
    ],
  },
];
const outline = [
  "overview",
  ...groups.flatMap((group) => [
    group.id,
    ...group.topics.map((topic) => topic.id),
  ]),
];

export default function Methods() {
  const [contentsOpen, setContentsOpen] = useState(false);
  const [entry, setEntry] = useState(() => window.location.hash.slice(1));
  const [active, setActive] = useState(
    outline.includes(entry) ? entry : "overview",
  );
  const returnTo =
    groups.flatMap((group) => group.topics).find((topic) => topic.id === entry)
      ?.scene ?? "opening";

  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    let frame = 0;
    function update() {
      frame = 0;
      const readingLine = Math.min(160, window.innerHeight * 0.25);
      let visible = "overview";
      for (const id of outline) {
        const heading = document.getElementById(id)?.getBoundingClientRect();
        if (heading && heading.top <= readingLine) visible = id;
      }
      const scrollEnd = document.documentElement.scrollHeight - window.innerHeight;
      setActive(scrollEnd > 0 && window.scrollY >= scrollEnd - 2 ? "limits" : visible);
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function changedAnchor() {
      setEntry(window.location.hash.slice(1));
      queue();
    }
    update();
    window.addEventListener("hashchange", changedAnchor);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", changedAnchor);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <main className="methods">
      <div className="wrap methods-layout">
        <aside className="methods-sidebar">
          <a className="methods-return" href={`./#${returnTo}`}>
            <span aria-hidden="true">← </span>Return to the story
          </a>
          <nav aria-label="On this page" data-expanded={contentsOpen}>
            <p>On this page</p>
            <button
              type="button"
              className="methods-toc-toggle"
              aria-controls="methods-contents"
              aria-expanded={contentsOpen}
              onClick={() => setContentsOpen(open => !open)}
            >On this page <span aria-hidden="true">{contentsOpen ? "−" : "+"}</span></button>
            <ul id="methods-contents">
              <li>
                <a
                  href="#overview"
                  aria-current={active === "overview" ? "location" : undefined}
                >
                  Overview
                </a>
              </li>
              {groups.map((group) => (
                <li key={group.id}>
                  <a
                    href={`#${group.id}`}
                    aria-current={active === group.id ? "location" : undefined}
                  >
                    {group.title}
                  </a>
                  <ul>
                    {group.topics.map((topic) => (
                      <li key={topic.id}>
                        <a
                          href={`#${topic.id}`}
                          aria-current={
                            active === topic.id ? "location" : undefined
                          }
                        >
                          {topic.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
        <article>
          <header id="overview">
            <h1>Methodology</h1>
            <p>
              This project follows the July 2026 wildfire smoke from satellite
              observations to ground measurements. This page explains where the
              data came from, how we compared readings, and what those
              comparisons can tell us.
            </p>
          </header>
          <section className="methods-group" id="data-foundations">
            <h2>Data foundations</h2>
            <section id="archive">
              <h3>Satellite archive</h3>
              <p>
                NOAA analysts use satellite imagery to outline visible smoke and
                classify it as light, medium, or heavy. The continental timeline
                uses the V6 reel’s simplified daily NOAA outlines and Natural
                Earth geography. Its dates follow UTC. The original daily
                archive data and polygon time ranges remain in the project data.
                Where polygons overlap at Penn State, the station readout uses
                the highest mapped class.
              </p>
              <ul>
                <li>
                  <a href="https://satepsanone.nesdis.noaa.gov/pub/FIRE/HMS/">
                    NOAA Hazard Mapping System archive
                  </a>
                </li>
                <li>
                  <a href="https://www.naturalearthdata.com/about/terms-of-use/">
                    Natural Earth geography and terms of use
                  </a>
                </li>
              </ul>
            </section>
            <section id="light">
              <h3>Light through smoke</h3>
              <p>
                The 3D passage, generated landscape, and ray diagram are
                illustrations. The smoke volume in the passage is procedural.
                Its apparent depth, colour, and density are design choices, with
                no atmospheric measurements behind them. The diagram shows how
                particles can scatter or absorb light.
              </p>
              <a href="https://doi.org/10.1029/2022JD037446">
                Study on smoke and surface radiation
              </a>
            </section>
          </section>
          <section className="methods-group" id="sunlight-and-energy">
            <h2>Sunlight and energy</h2>
            <section id="station">
              <h3>Penn State measurements</h3>
              <p>
                The matched comparison uses morning minutes on July 13–15 with
                valid radiation readings, clear airport sky reports, and solar
                zenith angles in four shared 5° bins from 25° to 45°. Each day
                is weighted using the July 13 sample counts by bin. The July 13
                and 14 comparison uses 117 and 116 minutes. The airport is about
                16 km from the station. Its sky reports can miss thin clouds.
              </p>
              <dl>
                <dt>Direct normal irradiance (DNI)</dt>
                <dd>
                  Light from the sun measured perpendicular to the beam. Its
                  contribution on a flat surface is DNI multiplied by the cosine
                  of the solar zenith angle.
                </dd>
                <dt>Diffuse horizontal irradiance (DHI)</dt>
                <dd>
                  Light reaching a horizontal surface after scattering through
                  the sky.
                </dd>
                <dt>Global horizontal irradiance (GHI)</dt>
                <dd>
                  Total light on a horizontal surface, including the horizontal
                  component of the direct beam plus diffuse light.
                </dd>
              </dl>
              <p>
                The matched direct beam fell 31.9%, diffuse light rose 109.9%,
                and total horizontal light fell 10.0%. The weighted mean of the
                per-minute diffuse share went from 15.3% to 35.7%. The daily
                chart calculates the share from daily totals.
              </p>
              <p>
                For the July chart, valid daylight minute readings are
                integrated into daily totals. A metric is withheld when fewer
                than 95% of observed daylight minutes are valid. July 31 is
                withheld because the available record stops before the end of
                the EDT day.
              </p>
              <a href="https://gml.noaa.gov/grad/surfrad/">
                NOAA Surface Radiation Budget Network
              </a>
            </section>
            <section id="grid">
              <h3>Solar generation</h3>
              <p>
                The solar chart uses ISO New England’s daily estimates of
                behind-the-meter generation supplied with the V6 reel. We
                divided megawatt-hours by 1,000 to show gigawatt-hours. The
                comparison between July 13 and July 15 is a comparison of daily
                totals. ISO New England’s separate estimate of reductions of up
                to about half applies to periods during July 15–16. Weather and
                rooftop output also affect the demand visible to the grid
                operator.
              </p>
              <p>
                The solar farm, houses, corn canopy, and street are procedural
                scenes from V6. They do not depict the named monitoring sites,
                installations or neighbourhoods. Viewpoint, light, haze, and the
                corn geometry are illustrative and do not represent measured
                conditions.
              </p>
              <ul>
                <li>
                  <a href={isoSlides}>ISO New England operator report</a>
                </li>
                <li>
                  <a href="https://isonewswire.com/2026/09/15/summer-2026-recap-new-england-power-grid-operates-reliably-through-multiple-hot-spells/">
                    ISO New England summer review
                  </a>
                </li>
              </ul>
            </section>
          </section>
          <section className="methods-group" id="agriculture-methods">
            <h2>Agriculture</h2>
            <section id="canopy">
              <h3>Light in the canopy</h3>
              <p>
                The interactive canopy shows changes in light qualitatively. It
                has no crop or yield model. Scattered light can reach lower
                leaves, while dense smoke can also reduce the total light
                available. The Ohio crop study describes the 2023 growing season
                and does not isolate smoke as the cause of the observed yield.
              </p>
              <ul>
                <li>
                  <a href="https://doi.org/10.1002/cft2.20299">
                    Ohio crop study
                  </a>
                </li>
                <li>
                  <a href="https://extension.psu.edu/wildfire-smoke-growing-crops-through-the-haze">
                    Penn State Extension on crops and smoke
                  </a>
                </li>
              </ul>
            </section>
            <section id="crop-explorer">
              <h3>Pollination and crop stages</h3>
              <p>
                The seven crop profiles use crop biology sources linked beneath
                each profile. The questions depend on the fields and cultivars
                in flower or at a particular growth stage when smoke arrives.
                The insect studies used different treatments and species.
              </p>
              <ul>
                <li>
                  <a href="https://doi.org/10.1111/1365-2435.70082">
                    Kaminskaia et al.
                  </a>{" "}
                  combined warming and reduced light in a study of wildflowers
                  and a solitary bee.
                </li>
                <li>
                  <a href="https://doi.org/10.1111/een.12952">Liu et al.</a>{" "}
                  used incense smoke and tethered painted lady butterflies to
                  study flight.
                </li>
                <li>
                  <a href="https://pubmed.ncbi.nlm.nih.gov/35063287/">
                    Ryalls et al.
                  </a>{" "}
                  tested flower visitation under diesel exhaust and ozone.
                </li>
              </ul>
              <p>
                These experiments do not establish a measured July 2026 crop or
                pollination effect. A field study could record cultivar, bloom
                and growth stage, then compare pollinator visits, fruit set, and
                yield across farms and seasons. Pair those observations with
                light above and within the canopy, local PM₂.₅, and weather. To
                isolate the role of smoke, researchers would need comparison
                fields and records of other stresses such as heat and water
                availability.
              </p>
            </section>
          </section>
          <section className="methods-group" id="exposure-methods">
            <h2>Exposure and limitations</h2>
            <section id="ground-reports">
              <h3>Ground readings and community impacts</h3>
              <p>
                Minnesota DNR reports an hourly PM₂.₅ concentration at one site.
                New York City reports a regional AQI peak. These are different
                measures and neither is calculated by this project. Minnesota
                DNR’s unrounded Virginia reading was 1,131.4 µg/m³ for the hour
                reported at 7 a.m. CDT on July 16. PM₂.₅ refers to particles
                generally 2.5 micrometres or smaller. The concentration is their
                mass per cubic metre of air. An hourly concentration cannot be
                read as a daily mean or converted directly to the city’s
                reported AQI.
              </p>
              <p>
                Toledo Eastside Pump Station on July 16 (377.02 µg/m³),
                Uniontown on July 17 (193.26 µg/m³), and State College on July
                16 (132.50 µg/m³) are provisional site means from the project’s
                supplied AirNow analysis. Each uses 24 valid hourly observations
                grouped by EDT date. The archived export has not been
                independently validated or certified for this project. The
                regional exhibit rounds concentrations to whole numbers. The
                State College timeline shows one decimal place for July 13–20.
                Each plotted day has 24 valid hours. The NOAA class is the UTC
                archive day at the Penn State radiation station and the particle
                reading is the EDT daily mean from a separate State College air
                monitor.{" "}
                <a href="https://www.airnow.gov/about-the-data/">
                  About AirNow data
                </a>
              </p>
              <p>
                The Michigan briefing compares July 16–19 with the same weekdays
                one week earlier. Wisconsin reports a July count against its
                2021–2025 July average. These summaries use different time
                windows and describe emergency visits during the event. They do
                not isolate how many visits the smoke caused. The Milwaukee work
                pause and New York cooling centres describe different responses
                to local conditions.
              </p>
              <ul>
                <li>
                  <a href="https://www.dnr.state.mn.us/climate/journal/extreme-smoke-july-2026.html">
                    Minnesota DNR smoke report
                  </a>
                </li>
                <li>
                  <a href="https://www.nyc.gov/site/em/about/press-releases/20260719_pr_NYCEM-Thanks-New-Yorkers-as-Wildfire-Smoke-Response-Concludes.page">
                    New York City response
                  </a>
                </li>
                <li>
                  <a href="https://www.michigan.gov/egle/-/media/Project/Websites/egle/Documents/Programs/AQD/Air-Advisory-Council/Presentations/2026-8-12-your-health-and-wildfire-smoke.pdf">
                    Michigan health department briefing
                  </a>
                </li>
                <li>
                  <a href="https://dnr.wisconsin.gov/sites/default/files/topic/AirQuality/AMSG/20260917Presentation.pdf#page=30">
                    Wisconsin DNR briefing
                  </a>
                </li>
                <li>
                  <a href="https://www.wpr.org/news/worst-smoke-levels-record-hazardous-air-conditions-wisconsin">
                    Wisconsin Public Radio on Milwaukee
                  </a>
                </li>
              </ul>
            </section>
            <section id="limits">
              <h3>Limits of the comparison</h3>
              <p>
                The smoke archive records outlines in UTC. The daily radiation
                chart uses EDT. A polygon over the station gives neither plume
                height nor ground concentration. The airport is about 16 km from
                the station, and its sky reports can miss thin or distant
                clouds. The comparison describes the light that was measured
                under those conditions.
              </p>
            </section>
          </section>
        </article>
      </div>
    </main>
  );
}
