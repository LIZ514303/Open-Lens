import {
Modal,
Setting,
MarkdownView,
Notice
}
from "obsidian";


import OpenLensPlugin
from "../main";

export class ForgettingReminderModal
extends Modal{


plugin:OpenLensPlugin;


options:any;

private pathSetting!:HTMLElement;

private scopeMode:
"vault"
|
"path";


sourcePath:string;

blockId:string;


onSave:any;



constructor(

plugin:OpenLensPlugin,

options:any={},

onSave:any=null,

sourcePath:string="",

blockId:string=""

){


super(plugin.app);


this.plugin=plugin;


this.sourcePath=sourcePath;

this.blockId=blockId;
if(!this.blockId){

    this.blockId =
    "forgetting-" +
    Date.now();

}


this.onSave=onSave;


this.options={


scope:"vault",

limit:10,


background:"#202020",


cardColor:"#2a2a2a",


displayMode:"fill",


lowRiskColor:"#4ade80",


mediumRiskColor:"#facc15",


highRiskColor:"#ef4444",


...options

};



this.scopeMode =
this.options.scope==="vault"
?
"vault"
:
"path";

this.onSave=onSave;

this.sourcePath=sourcePath;

if(!this.options.scope){

this.options.scope="vault";

}
}



onOpen(){


const {
contentEl
}=this;


contentEl.empty();

contentEl.createEl(
"h2",
{
text:
this.sourcePath
?
"Edit Forgetting Reminder"
:
"Insert Forgetting Reminder"
}
);
this.pathSetting =
contentEl.createDiv();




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
String(
this.options.limit
)
);


text.onChange(
value=>{


this.options.limit =
Number(value);


});


}

);

new Setting(contentEl)

.setName(
"Display Mode"
)

.setDesc(
"Component layout style"
)

.addDropdown(
dropdown=>{


dropdown

.addOption(
"compact",
"Compact"
)

.addOption(
"fill",
"Fill"
)


.setValue(
this.options.displayMode
)


.onChange(
value=>{


this.options.displayMode=value;


}

);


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
);


picker.onChange(
value=>{


this.options.background=value;


});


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
);


picker.onChange(
value=>{


this.options.cardColor=value;


});


}

);

new Setting(contentEl)

.setName(
"Low Risk Color"
)

.addColorPicker(
picker=>{


picker.setValue(
this.options.lowRiskColor
);


picker.onChange(
value=>{


this.options.lowRiskColor=value;


}

);


}

);

new Setting(contentEl)

.setName(
"Medium Risk Color"
)

.addColorPicker(
picker=>{


picker.setValue(
this.options.mediumRiskColor
);


picker.onChange(
value=>{


this.options.mediumRiskColor=value;


}

);


}

);

new Setting(contentEl)

.setName(
"High Risk Color"
)

.addColorPicker(
picker=>{


picker.setValue(
this.options.highRiskColor
);


picker.onChange(
value=>{


this.options.highRiskColor=value;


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
this.save();


}

);


}

);


}




save(){


if(this.onSave){


this.onSave(
this.options
);


}


else{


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
type:forgetting
id:${this.blockId}
scope:${this.options.scope}
limit:${this.options.limit}
displayMode:${this.options.displayMode}
background:${this.options.background}
cardColor:${this.options.cardColor}
lowRiskColor:${this.options.lowRiskColor}
mediumRiskColor:${this.options.mediumRiskColor}
highRiskColor:${this.options.highRiskColor}
\`\`\`
`;

view.editor
.replaceSelection(
block
);



}

this.close();
}

renderPathInput(){

    if(this.pathSetting){

        this.pathSetting.empty();

    }


    if(
        this.scopeMode==="path"
    ){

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
                    :
                    this.options.scope
                );


                text.onChange(
                    value=>{


                        this.options.scope=value;


                    }
                );


            }
        );

    }

}


}