export interface OpenLensComponent {


type:
"activity"
|
"trend"
|
"forgetting";


options?:Record<string,string>;

}

export interface HeatmapConfig {

    scope:string;

    limit:number;


    // UI

    background:string;

    cardColor:string;

    barColor:string;

    radius:number;

}

export interface ForgettingItem {

title:string;

path:string;

forgettingScore:number;

lastReviewed:number;

lastOpened:number;

openCount:number;

stayTime:number;

mastery:number;

}