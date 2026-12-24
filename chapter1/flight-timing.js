// Simulation time keeps camera cuts, audio and animation together even when paused.
export const FLIGHT_SECONDS=20,CABIN_START=6,CABIN_SECONDS=8.2;
export const insideCabin=a=>a?.phase==='flight'&&a.t>=CABIN_START&&a.t<CABIN_START+CABIN_SECONDS;
export const overOcean=a=>a?.intl&&a.phase==='flight'&&a.t>=CABIN_START+CABIN_SECONDS&&a.t<CABIN_START+CABIN_SECONDS+12;
export const flightClock=a=>!a.intl?a.t:a.t-Math.max(0,Math.min(12,a.t-(CABIN_START+CABIN_SECONDS)));
