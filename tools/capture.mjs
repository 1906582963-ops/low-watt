import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright-core')
const root=fileURLToPath(new URL('../',import.meta.url))
const output=process.argv[2]
const names=[
  'screenshots/01-cover.jpg','screenshots/02-crank-dilemma.jpg',
  'screenshots/03-blackout-hunt.jpg','screenshots/04-escape-ascent-complete.jpg',
  'candidates/05-death-filament-lost.jpg'
]
const cues=[/OBSERVING/,/HEARD THE CRANK/,/BLACKOUT HUNT/,/ASCENT COMPLETE/,/FILAMENT LOST/]
const origin='http://127.0.0.1:8471'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
async function render(number){
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin!==origin){
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({path:resolve(root,'game',url.pathname==='/'?'index.html':url.pathname.slice(1))})
  })
  await page.goto(origin+'/?shot='+number)
  await page.waitForSelector('html[data-ready=yes]',{state:'attached',timeout:20000})
  const hud=await page.locator('body').innerText()
  assert.match(hud,cues[number-1])
  assert.match(hud,/PAGES [0-9]\/9/)
  const jpeg=await page.screenshot({type:'jpeg',quality:86})
  assert(jpeg.length<=262144)
  assert.deepEqual(errors,[])
  await page.close()
  return jpeg
}
try{
  for(const [i,name] of names.entries()){
    const data=await render(i+1)
    assert(data.equals(await render(i+1)),'Frame changed on reload: '+name)
    if(output){
      const file=resolve(output,name)
      await mkdir(dirname(file),{recursive:true})
      await writeFile(file,data)
    }else{
      assert(data.equals(await readFile(resolve(root,name))),'Local JPEG differs: '+name)
    }
    console.log('PASS  '+name+'  '+data.length+' bytes')
  }
}finally{
  await browser.close()
}
