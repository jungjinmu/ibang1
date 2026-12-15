/* Use --browser and --sql to include the optional integration suites. */
'use strict';
const {spawnSync}=require('node:child_process');
const flags=new Set(process.argv.slice(2));
const all=flags.has('--all'),sql=all||flags.has('--sql'),browser=all||flags.has('--browser');
const checks=[
 ['test.js'],['parse.test.js'],['zip.test.js'],['ai-shared.test.js'],
 ['short-links.test.js',...(sql?['--sql']:[])],['issuance.test.js',...(sql?['--sql']:[])],
 ['economics.test.js',...(sql?['--sql']:[])],['recap.test.js'],['ab-scene.test.js',...(sql?['--sql']:[])],['scene-selector.test.js']
];
if(browser)checks.push(['android-share.test.js'],['browser-regression.test.js']);
for(const check of checks){
 console.log('\n'+check.join(' '));
 const result=spawnSync(process.execPath,check,{cwd:__dirname,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0){process.exitCode=result.status||1;break;}
}
