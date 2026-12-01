import { useState } from 'react';
import { publicUrl } from './shared';
import { AtmosphericDescent, UrbanJourney } from './cinematic/Sequences';
import './Consequences.css';

const reports = [
  {
    id: 'virginia', place: 'Virginia, Minnesota', when: 'July 16, 2026 · 7 a.m. CDT',
    value: '1,131', unit: 'µg/m³ · fine particles over one hour',
    body: 'A monitor in Virginia, Minnesota, recorded this reading in one hour.',
    source: 'E22-0',
  },
  {
    id: 'toledo', place: 'Toledo, Ohio', when: 'July 16, 2026 · EDT',
    value: '377', unit: 'µg/m³ · daily average, provisional',
    body: 'Average for the day at Toledo’s Eastside Pump Station.',
    source: null,
  },
  {
    id: 'uniontown', place: 'Uniontown, Pennsylvania', when: 'July 17, 2026 · EDT',
    value: '193', unit: 'µg/m³ · daily average, provisional',
    body: 'Average for the day at the Uniontown monitor.',
    source: null,
  },
  {
    id: 'state-college', place: 'State College, Pennsylvania', when: 'July 16, 2026 · EDT',
    value: '133', unit: 'µg/m³ · daily average, provisional',
    body: 'Average for the day at the State College air monitor, a different site from the station that measured sunlight.',
    source: null,
  },
  {
    id: 'new-york', place: 'New York City', when: 'July 16, 2026 · 10 p.m. EDT',
    value: '289', unit: 'Air Quality Index · city-reported peak',
    body: 'New York City reported a Very Unhealthy AQI during a heat emergency. The city distributed masks and kept cooling centres open.',
    source: 'E20-0',
  },
] as const;

export default function Consequences({ sources }: { sources: { id: string; url: string; title: string }[] }) {
  const [selected, setSelected] = useState(0);
  const report = reports[selected];
  const source = sources.find((item) => item.id === report.source);
  return (
    <>
      <AtmosphericDescent />
      <UrbanJourney />
      <section className="ground-air" id="ground-air" aria-labelledby="ground-air-title">
        <div className="ground-air-frame">
          <img src={publicUrl('assets/optimized/smoke26-1800.webp')} width="1800" height="1012" alt="" loading="lazy" />
          <div className="wrap">
            <h2 id="ground-air-title" tabIndex={-1}>What ground monitors recorded</h2>
            <p>The monitors captured different peaks from Minnesota to New York as smoke moved east.</p>
            <p className="ground-air-credit">July 14 satellite image · Lauren Dauphin / NASA Earth Observatory / NOAA-21 VIIRS</p>
          </div>
        </div>
        <div className="wrap ground-air-layout">
          <div>
            <fieldset className="ground-air-controls">
              <legend>Choose a place</legend>
              {reports.map((item, index) => (
                <button key={item.id} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.place}</button>
              ))}
            </fieldset>
            <p>The monitors in Minnesota, Ohio and Pennsylvania measured tiny particles in the air. New York reported an air-quality index (AQI) to show how unhealthy the air was. <a href="?view=methods#ground-reports">How to read these numbers</a></p>
          </div>
          <div aria-live="polite" className="ground-air-report">
            <div key={report.id} className="evidence-reveal">
              <p className="ground-air-when">{report.when}</p>
              <p className="ground-air-value">{report.value}</p>
              <h3>{report.unit}</h3>
              <p>{report.body}</p>
              {source
                ? <a className="reference-text" href={source.url}>{source.title.split(' | ')[0]} report</a>
                : <a className="reference-text" href="?view=methods#ground-reports">AirNow analysis and limitations</a>}
            </div>
          </div>
        </div>
      </section>
      <section className="story-ending" id="prepare" aria-labelledby="prepare-title">
        <div className="wrap ending-fieldnotes">
          <header>
            <h2 id="prepare-title" tabIndex={-1}>Before the next smoke day</h2>
            <p>A smoky sky can change the light over a solar farm or a field. For decisions about work or play outdoors, the reading to check is the air near you.</p>
            <a href="?view=methods">Read the methodology</a>
          </header>
          <div className="ending-actions">
            <section>
              <h3>Check the air where you live</h3>
              <p>Bookmark the AirNow map, sign up for local alerts and choose a place with cleaner air before smoke arrives.</p>
              <a href="https://fire.airnow.gov/">Open the Fire and Smoke Map</a>
              <a href="https://www.epa.gov/wildfires/how-create-cleaner-air-room-home">Set up a cleaner-air room</a>
            </section>
            <section>
              <h3>Make a plan for outdoor shifts</h3>
              <p>Assign someone to check local air quality and decide when to move work indoors or reschedule. Pick a place where the crew can cool off if it’s hot and smoky.</p>
            </section>
            <section>
              <h3>Follow crops from bloom to harvest</h3>
              <p>Growers and local extension teams can record what’s flowering when smoke arrives. Measure the light at the leaves, count bee visits and track how much fruit develops. Repeat that work across farms and seasons to see which crops are most affected.</p>
              <a href="?view=methods#crop-explorer">See the crop research questions</a>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}
