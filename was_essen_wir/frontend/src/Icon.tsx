import type {CSSProperties} from 'react';

const paths={
 home:'m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 calendar:'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
 dishes:'M4 3v6a3 3 0 0 0 6 0V3M7 3v19M20 22V3c-4 0-5 5-5 9h5',
 shopping:'m3 3 2 2 3 12h11l3-10H6M9 21h.01M18 21h.01',
 history:'M3 11a9 9 0 1 1 2.6 7.4M3 4v7h7m2-4v5l3 2',
 users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M15 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-2-5h4l.7 3 2 .9 2.8-.9 2 3.5-2.1 2.1v2.8l2.1 2.1-2 3.5-2.8-.9-2 .9-.7 3h-4l-.7-3-2-.9-2.8.9-2-3.5 2.1-2.1v-2.8L2.5 9.5l2-3.5 2.8.9 2-.9Z',
 pot:'M5 10h14v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8Zm-3 3h3m14 0h3M8 6V3m4 3V2m4 4V3',
 check:'m5 12 4 4L19 6',
 refresh:'M20 7a8 8 0 0 0-13-3L3 8m0-5v5h5m-4 9a8 8 0 0 0 13 3l4-4m0 5v-5h-5',
 pencil:'m16 3 5 5M4 20l4-1L21 6a2.1 2.1 0 0 0-3-3L5 16l-1 4Z',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 plus:'M12 5v14M5 12h14',
 close:'m6 6 12 12M6 18 18 6',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 chevron:'m9 5 7 7-7 7',
 heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
};
export type IconName=keyof typeof paths;
export function Icon({name,size=21,style}:{name:IconName;size?:number;style?:CSSProperties}){
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={style}><path d={paths[name]}/></svg>;
}
