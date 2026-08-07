import {
Modal,
Setting, MarkdownView, App,
NumberValue, Notice
} from "obsidian";


import OpenLensPlugin
from "../main";



export class ActivityHeatmapModal
extends Modal{

plugin:OpenLensPlugin;

options:any;


private inputs:any = {};

scopeMode!:
"vault"
|
"path" ;


sourcePath:string="";

blockId:string;

pathSetting!: HTMLElement;

limit=Number()

onSave:any;


renderPathInput(){

    if(this.pathSetting){
        this.pathSetting.empty();
    }


    if(this.scopeMode==="path"){

        this.pathSetting =
        this.contentEl.createDiv();


        new Setting(
            this.pathSetting
        )
        .setName(
            "Relative Path"
        )
        .setDesc(
            "Folder or file path inside your vault"
        )
        .addText(
            text=>{

                text.setPlaceholder(
                    "01 Knowledge/AI"
                );
                text.setValue(
                this.options.scope==="vault"
                ?
                ""
                : this.options.scope
                );

                text.onChange(
                    value=>{

                        this.sourcePath=value;
                        this.options.scope=value;

                    }
                );

            }
        );

    }

}


constructor(
plugin:OpenLensPlugin,
options:any = {},
onSave:any=null,
sourcePath:string="",
blockId:string=""
){

super(plugin.app);

this.sourcePath = sourcePath;

this.blockId=blockId;

this.plugin=plugin;

this.options={

scope:"vault",

limit:10,

background:"#202020",

cardColor:"#2a2a2a",

barColor:"#dc81cf",


...options

};
this.scopeMode =
this.options.scope==="vault"
?
"vault"
:
"path";

this.onSave=onSave;
}



onOpen(){

console.log(
"ACTIVITY MODAL OPEN"
);
const {
contentEl
}=this;


contentEl.empty();

this.pathSetting =
contentEl.createDiv();

contentEl.createEl(
"h2",
{
text:"Insert Activity Heatmap"
}
);




new Setting(this.contentEl)

.setName(
"Scope Type"
)


.setDesc(
"Vault path, folder or file"
)

.addDropdown(
dropdown=>{

dropdown
.addOption(
"vault",
"Entire Vault"
)

.addOption(
"path",
"Custom Path"
)

.setValue(
this.scopeMode
)


.onChange(
value=>{

this.scopeMode =
value as
"vault"|"path";

if(value==="vault"){

this.options.scope="vault";

}
else{

if(this.options.scope==="vault"){

this.options.scope="";

}

}


this.renderPathInput();
}

);


}
);

this.renderPathInput();



new Setting(contentEl)

.setName(
"Limit"
)

.addText(
text=>{


text.setValue(
String(this.options.limit)
);


text.onChange(
value=>{

this.options.limit=
Number(value);

});


}

);





new Setting(contentEl)

.setName(
"Component Background"
)

.addColorPicker(
picker=>{


picker.setValue(
this.options.background
??
"#202020"
);
picker.onChange(
(value)=>{

this.options.background = value;

}

);

}
);



new Setting(contentEl)

.setName(
"Card Background"
)

.addColorPicker(
picker=>{


picker.setValue(
this.options.cardColor
??
"#2a2a2a"
);
picker.onChange(
(value)=>{

this.options.cardColor=value;

}

);

}
);



new Setting(contentEl)

.setName(
"Heat Bar Color"
)

.addColorPicker(
picker=>{


picker.setValue(
    this.options.barColor
??
"#7c3aed"
);
picker.onChange(
(value)=>{

this.options.barColor=value;

}

);

}
);


new Setting(contentEl)
.addButton(
button=>{

button
.setButtonText(
"Save"
)
.setCta()
.onClick(
()=>{

console.log("SAVE BUTTON CLICK");
this.save();

});

}
);


}

save(){

console.log(
"ENTER SAVE FUNCTION"
);

if(this.onSave){

console.log(
"CALL ONSAVE"
);

this.onSave(
this.options
);

}
else{

this.insert();

}



this.close();
}

insert(){

console.log(
"INSERT FUNCTION"
);

const view =
this.app.workspace
.getActiveViewOfType(
MarkdownView
);



if(!view){
    new Notice(
"No active markdown file"
);

    return;
}

const editor =
view.editor;

if(!this.blockId){

    this.blockId =
    "forgetting-" +
    Date.now();

}
const block =
`
\`\`\`open-lens
type:activity
id:${this.blockId}
scope:${this.scopeMode==="vault" ? "vault" : this.sourcePath}
limit:${this.options.limit}
background:${this.options.background}
cardColor:${this.options.cardColor}
barColor:${this.options.barColor}
\`\`\`
`;


view.editor
.replaceSelection(
block
);


}
updateBlock(){

console.log(
"update existing heatmap",
this.options
);

}


}