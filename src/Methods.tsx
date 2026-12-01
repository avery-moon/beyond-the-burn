import { useEffect } from 'react';
import { isoSlides } from './cinematic/data';

const entries = [
  { id: 'archive', title: 'Satellite archive' },
  { id: 'light', title: 'Light through smoke' },
  { id: 'station', title: 'Penn State measurements' },
  { id: 'grid', title: 'Solar generation' },
  { id: 'canopy', title: 'Crop canopies' },
  { id: 'crop-explorer', title: 'Pollination and crop stages' },
  { id: 'ground-reports', title: 'Ground readings and community impacts' },
  { id: 'limits', title: 'Limits of the comparison' },
];

export default function Methods() {
  const anchor = window.location.hash.slice(1);
  const returnTo = anchor === 'canopy' ? 'canopy' : anchor === 'crop-explorer' ? 'reproduction' : anchor === 'grid' ? 'solar' : anchor === 'archive' ? 'follow-smoke' : anchor === 'ground-reports' ? 'ground-air' : 'measurement';
  useEffect(() => {
    document.getElementById(anchor)?.scrollIntoView?.();
  }, [anchor]);

  return (
    <main className="methods">
      <div className="wrap methods-layout">
        <aside>
          <a href={`./#${returnTo}`}>Return to the story</a>
          <nav aria-label="Methods contents">
            {entries.map(({ id, title }) => <a key={id} href={'#' + id}>{title}</a>)}
          </nav>
        </aside>
        <article>
          <h1>How we followed the smoke</h1>
          <p>The story brings together dated satellite photographs, NOAA’s smoke archive, and light measurements from a station in Pennsylvania. Each answers a different question.</p>
          <section id="archive">
            <h2>Satellite archive</h2>
            <p>NOAA analysts use satellite imagery to outline visible smoke and classify it as light, medium or heavy. The continental timeline uses the V6 reel’s simplified daily NOAA outlines and Natural Earth geography. Its dates follow UTC. The original daily archive data and polygon time ranges remain in the project data. Where polygons overlap at Penn State, the station readout uses the highest mapped class.</p>
            <ul>
              <li><a href="https://satepsanone.nesdis.noaa.gov/pub/FIRE/HMS/">NOAA Hazard Mapping System archive</a></li>
              <li><a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth geography and terms of use</a></li>
            </ul>
          </section>
          <section id="light">
            <h2>Light through smoke</h2>
            <p>The 3D passage, generated landscape and ray diagram are illustrations. The smoke volume in the passage is procedural. Its apparent depth, colour, and density are design choices, with no atmospheric measurements behind them. The diagram shows how particles can scatter or absorb light.</p>
            <a href="https://doi.org/10.1029/2022JD037446">Study on smoke and surface radiation</a>
          </section>
          <section id="station">
            <h2>Penn State measurements</h2>
            <p>The matched comparison uses morning minutes on July 13–15 with valid radiation readings, clear airport sky reports, and solar zenith angles in four shared 5° bins from 25° to 45°. Each day is weighted using the July 13 sample counts by bin. The July 13 and 14 comparison uses 117 and 116 minutes. The airport is about 16 km from the station. Its sky reports can miss thin clouds.</p>
            <dl>
              <dt>Direct normal irradiance (DNI)</dt><dd>Light from the sun measured perpendicular to the beam. Its contribution on a flat surface is DNI multiplied by the cosine of the solar zenith angle.</dd>
              <dt>Diffuse horizontal irradiance (DHI)</dt><dd>Light reaching a horizontal surface after scattering through the sky.</dd>
              <dt>Global horizontal irradiance (GHI)</dt><dd>Total light on a horizontal surface, including the horizontal component of the direct beam plus diffuse light.</dd>
            </dl>
            <p>The matched direct beam fell 31.9%, diffuse light rose 109.9%, and total horizontal light fell 10.0%. The weighted mean of the per-minute diffuse share went from 15.3% to 35.7%. The daily chart calculates the share from daily totals.</p>
            <p>For the July chart, valid daylight minute readings are integrated into daily totals. A metric is withheld when fewer than 95% of observed daylight minutes are valid. July 31 is withheld because the available record stops before the end of the EDT day.</p>
            <a href="https://gml.noaa.gov/grad/surfrad/">NOAA Surface Radiation Budget Network</a>
          </section>
          <section id="grid">
            <h2>Solar generation</h2>
            <p>The solar chart uses ISO New England’s daily estimates of behind-the-meter generation supplied with the V6 reel. We divided megawatt-hours by 1,000 to show gigawatt-hours. The comparison between July 13 and July 15 is a comparison of daily totals. ISO New England’s separate estimate of reductions of up to about half applies to periods during July 15–16. Weather and rooftop output also affect the demand visible to the grid operator.</p>
            <p>The solar farm, houses, corn canopy, descent and street are procedural scenes from V6. They do not depict the named monitoring sites, installations or neighbourhoods. Viewpoint, light, haze and the corn geometry are illustrative and do not represent measured conditions.</p>
            <ul>
              <li><a href={isoSlides}>ISO New England operator report</a></li>
              <li><a href="https://isonewswire.com/2026/09/15/summer-2026-recap-new-england-power-grid-operates-reliably-through-multiple-hot-spells/">ISO New England summer review</a></li>
            </ul>
          </section>
          <section id="canopy">
            <h2>Crop canopies</h2>
            <p>The interactive canopy shows changes in light qualitatively. It has no crop or yield model. Scattered light can reach lower leaves, while dense smoke can also reduce the total light available. The Ohio crop study describes the 2023 growing season and does not isolate smoke as the cause of the observed yield.</p>
            <ul><li><a href="https://doi.org/10.1002/cft2.20299">Ohio crop study</a></li><li><a href="https://extension.psu.edu/wildfire-smoke-growing-crops-through-the-haze">Penn State Extension on crops and smoke</a></li></ul>
          </section>
          <section id="crop-explorer">
            <h2>Pollination and crop stages</h2>
            <p>The seven crop profiles use crop biology sources linked beneath each profile. The questions depend on the fields and cultivars in flower or at a particular growth stage when smoke arrives. The insect studies used different treatments and species.</p>
            <ul>
              <li><a href="https://doi.org/10.1111/1365-2435.70082">Kaminskaia et al.</a> combined warming and reduced light in a study of wildflowers and a solitary bee.</li>
              <li><a href="https://doi.org/10.1111/een.12952">Liu et al.</a> used incense smoke and tethered painted lady butterflies to study flight.</li>
              <li><a href="https://pubmed.ncbi.nlm.nih.gov/35063287/">Ryalls et al.</a> tested flower visitation under diesel exhaust and ozone.</li>
            </ul>
            <p>These experiments do not establish a measured July 2026 crop or pollination effect. A field study could record cultivar, bloom and growth stage, then compare pollinator visits, fruit set and yield across farms and seasons. Pair those observations with light above and within the canopy, local PM₂.₅ and weather. To isolate the role of smoke, researchers would need comparison fields and records of other stresses such as heat and water availability.</p>
          </section>
          <section id="ground-reports">
            <h2>Ground readings and community impacts</h2>
            <p>Minnesota DNR reports an hourly PM₂.₅ concentration at one site. New York City reports a regional AQI peak. These are different measures and neither is calculated by this project. Minnesota DNR’s unrounded Virginia reading was 1,131.4 µg/m³ for the hour reported at 7 a.m. CDT on July 16. PM₂.₅ refers to particles generally 2.5 micrometres or smaller. The concentration is their mass per cubic metre of air. An hourly concentration cannot be read as a daily mean or converted directly to the city’s reported AQI.</p>
            <p>Toledo Eastside Pump Station on July 16 (377.02 µg/m³), Uniontown on July 17 (193.26 µg/m³), and State College on July 16 (132.50 µg/m³) are provisional site means from the project’s supplied AirNow analysis. Each uses 24 valid hourly observations grouped by EDT date. The archived export has not been independently validated or certified for this project. The regional exhibit rounds concentrations to whole numbers. The State College timeline shows one decimal place for July 13–20. Each plotted day has 24 valid hours. The NOAA class is the UTC archive day at the Penn State radiation station and the particle reading is the EDT daily mean from a separate State College air monitor. <a href="https://www.airnow.gov/about-the-data/">About AirNow data</a></p>
            <p>The Michigan briefing compares July 16–19 with the same weekdays one week earlier. Wisconsin reports a July count against its 2021–2025 July average. These summaries use different time windows and describe emergency visits during the event. They do not isolate how many visits the smoke caused. The Milwaukee work pause and New York cooling centres describe different responses to local conditions.</p>
            <ul>
              <li><a href="https://www.dnr.state.mn.us/climate/journal/extreme-smoke-july-2026.html">Minnesota DNR smoke report</a></li>
              <li><a href="https://www.nyc.gov/site/em/about/press-releases/20260719_pr_NYCEM-Thanks-New-Yorkers-as-Wildfire-Smoke-Response-Concludes.page">New York City response</a></li>
              <li><a href="https://www.michigan.gov/egle/-/media/Project/Websites/egle/Documents/Programs/AQD/Air-Advisory-Council/Presentations/2026-8-12-your-health-and-wildfire-smoke.pdf">Michigan health department briefing</a></li>
              <li><a href="https://dnr.wisconsin.gov/sites/default/files/topic/AirQuality/AMSG/20260917Presentation.pdf#page=30">Wisconsin DNR briefing</a></li>
              <li><a href="https://www.wpr.org/news/worst-smoke-levels-record-hazardous-air-conditions-wisconsin">Wisconsin Public Radio on Milwaukee</a></li>
            </ul>
          </section>
          <section id="limits">
            <h2>Limits of the comparison</h2>
            <p>The smoke archive records outlines in UTC. The daily radiation chart uses EDT. A polygon over the station gives neither plume height nor ground concentration. The airport is about 16 km from the station, and its sky reports can miss thin or distant clouds. The comparison describes the light that was measured under those conditions.</p>
          </section>
        </article>
      </div>
    </main>
  );
}
