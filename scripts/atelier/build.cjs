const {buildSync}=require('esbuild'),path=require('node:path'),fs=require('node:fs')
const test=process.argv.includes('--test'),root='../../docs/atelier/Cloud'
if(!test)process.loadEnvFile('../../.env.local')
const env=k=>process.env['EXPO_PUBLIC_FIREBASE_'+k]
const config=test?{apiKey:'demo-key',appId:'demo-app',projectId:'demo-mfit',authDomain:'localhost'}:{apiKey:env('API_KEY'),authDomain:env('AUTH_DOMAIN'),projectId:env('PROJECT_ID'),appId:env('APP_ID')}
if(!Object.values(config).every(Boolean)||!test&&config.projectId!=='mfit-aprameya-in')throw Error('Check public web configuration')
const dir=path.resolve('../../node_modules')
buildSync({entryPoints:['client.js'],nodePaths:[dir],define:{MFIT_CONFIG:JSON.stringify(config),EMULATOR:JSON.stringify(test)},bundle:true,minify:true,format:'iife',outfile:test?'./node_modules/test-cloud17.js':root+'/cloud.js',legalComments:'eof'})
if(!test)fs.copyFileSync('../../docs/atelier/Intelligence/Apache-2.0.txt',root+'/LICENSE.txt')
