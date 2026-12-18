// The WebVPN gateway serves many unrelated campus applications on one origin.
const vpn=new URL('https://vpn.njupt.edu.cn:8443/http/webvpn35f994eca13c99939dc072124de9e7e8d058298921ede2bb096b0d45fab5cbe1')
const school='jwglxt.njupt.edu.cn'
function insideVPN(url){
  return url.origin===vpn.origin&&(url.pathname===vpn.pathname||url.pathname.startsWith(vpn.pathname+'/'))
}
const proxied=insideVPN(location)
export const unrelatedVPN=location.hostname===vpn.hostname&&!proxied
export const schoolSite=proxied||location.hostname===school
export const siteRoot=proxied?vpn.href+'/':location.origin+'/'
export const homepage=siteRoot+'xtgl/index_initMenu.html'

export function sitePath(url){
  return proxied?url.pathname.slice(vpn.pathname.length)||'/':url.pathname
}
export function sameSite(url){
  return url.origin===location.origin&&(!proxied||insideVPN(url))
}

// Resolve only links used by this script. Leave school forms and global
// networking APIs alone so the gateway can continue doing its own rewriting.
export function siteURL(raw,base=document.baseURI){
  if(!raw||typeof raw!=='string')return null
  try{
    const url=new URL(raw,base)
    if(!/^https?:$/.test(url.protocol)||url.username||url.password)return null
    if(sameSite(url))return url
    if(!proxied)return null
    const direct=url.hostname===school&&!url.port
    const local=url.origin===vpn.origin&&!/^(?:[a-z][\w+.-]*:|\/\/)/i.test(raw.trim())
    if((!direct&&!local)||/^\/(?:https?(?:-\d+)?\/|webvpn)/i.test(url.pathname))return null
    const target=new URL(siteRoot)
    target.pathname=vpn.pathname+url.pathname
    target.search=url.search
    target.hash=url.hash
    return target
  }catch{return null}
}

// Only accept the exact read-only query named by the caller. Read the
// school's menu parameters without running any inline event handler.
export function queryURL(node,path){
  const match=node.getAttribute('onclick')?.match(/clickMenu\(\s*['"](N\d+)['"]\s*,\s*['"]([^'"]+)['"]/i)
  for(const raw of [match?.[2],node.dataset.url,node.dataset.href,node.getAttribute('href')]){
    const url=siteURL(raw,siteRoot)
    if(!url||sitePath(url).toLowerCase()!==path.toLowerCase())continue
    if(match&&raw===match[2])url.searchParams.set('gnmkdm',match[1])
    url.searchParams.set('layout','default')
    return url.href
  }
  return null
}
