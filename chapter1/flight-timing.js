// Use the simulation clock so pausing freezes the passenger shot and its cues.
export const FLIGHT_SECONDS=20,CABIN_START=6,CABIN_SECONDS=8.2;
export const insideCabin=a=>a?.phase==='flight'&&a.t>=CABIN_START&&a.t<CABIN_START+CABIN_SECONDS;
