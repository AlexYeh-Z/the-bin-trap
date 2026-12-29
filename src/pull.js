// The fixed-shell thought experiment. Inputs in mm, s, kg, N and Pa.
// In the portable reader tools/build.js supplies the identical protocol.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../study/protocol.json'))
  else root.Pull = factory(root.protocol)
})(globalThis, function (spec) {
  'use strict'
  const {gravity:g, ambientPa:p0, rho} = spec.constants
  const flat = Object.freeze({count:0, width:0, depth:0})
  const direct = Object.freeze({method:'straight', speed:100})
  const area = bin => (bin==='round' ? Math.PI/4 : 1)*spec.bins[bin].width*spec.bins[bin].depth*1e-6
  function midpoint(bin) {
    const entries = Object.entries({...spec.common, ...spec.bins[bin].ranges})
    return {bin, ...Object.fromEntries(entries.map(([k,[lo,hi]])=>[k,(lo+hi)/2]))}
  }
  function envelope(d) {
    const side = spec.ducts.wall*2
    const face = d.count*(d.width+side)
    return {face, thickness:d.count ? d.depth+side : 0, box:face*(d.depth+side)}
  }
  function equivalent(bin,d,f,K,open) {
    if (!d.count || d.blocked || !open) return 0
    const L = spec.bins[bin].height - spec.ducts.clearance
    const Dh = 2*d.width*d.depth/(d.width+d.depth)
    return open*d.count*d.width*d.depth/Math.sqrt(K+f*L/Dh)
  }
  // Isothermal balance. At each implicit step, y = sqrt(deficit) solves
  // (V_new + p0 dt k) y² + p0 dt B y = V_old deficit_old + p0 ΔV.
  // Rationalize to avoid catastrophic cancellation near rest.
  function pressure(old,V,dV,dt,B,k) {
    const a = V+dV + p0*dt*k
    const b = p0*dt*B
    const c = V*old + p0*dV
    const y = c===0 ? 0 : 2*c/(b + Math.sqrt(b*b+4*a*c))
    return y*y
  }
  function motion(u,L,speed) {
    const z = 2*Math.PI*u
    const duration = 2*L/speed
    return {t:u*duration, x:L*(u-Math.sin(z)/(2*Math.PI)),
      v:speed*(1-Math.cos(z))/2, a:speed*1e-3*Math.PI*Math.sin(z)/duration}
  }
  function run(s,action=direct,duct=flat,opt={}) {
    const bin = spec.bins[s.bin], L = bin.stroke
    const {method,speed} = action, n = opt.steps ?? spec.constants.steps
    if (!(method in spec.actions.setup) || !(speed>0) || !Number.isInteger(n) || n<8) throw Error('Unknown motion or resolution')
    const A = s.fraction*area(s.bin), V0 = s.pocket*1e-6
    const duration = 2*L/speed, dt = duration/n, setup = spec.actions.setup[method]
    const threshold = s.shell*g*(opt.thresholdFactor ?? 1)
    const grip = s.grip*(method==='pinch'?s.pinch:method==='regather'?s.regather:1)
    const equivalentArea = equivalent(s.bin,duct,s.darcy,s.minor,s.open)
    const contact = opt.noContact ? 0 : s.drag*(1+s.extra*envelope(duct).box/bin.stripBudget)
    const B0 = Math.sqrt(2/rho)*1e-6, k = s.conduct*1e-6
    let previousX=0, previousR=0, deficit=0
    let peak=-1, reaction=0, airPeak=0, pressurePeak=0, at=0, work=0
    let cross=null, crossTime=null, residual=0, peakAir=0, peakDrag=0, peakRim=0
    const trace = opt.trace ? [] : null
    for(let i=0; i<=n; ++i) {
      const {x,t,v,a} = motion(i/n,L,speed), dx = (x-previousX)*1e-3
      const f = x/L, dV = A*dx, V = V0 + A*previousX*1e-3
      const gap = method==='straight'?0:s.gap*s.wrinkle*(method==='pinch'?1:Math.exp(-f/s.life))
      const B = B0*(s.leak + gap + equivalentArea)
      const old = deficit
      deficit = !i || opt.noAir ? 0 : pressure(old,V,dV,dt,B,k)
      const air = A*deficit
      const drag = contact*(1-s.fade*f)*(1+(s.startup-1)*Math.exp(-x/6))
      const rim = (opt.catchN || 0)*Math.exp(-(((x-9)/4)**2))
      const R = air + drag + rim, force = s.load*(g+a)+R
      if (R >= threshold && cross===null) { cross=x; crossTime=t }
      if (force>peak) { peak=force; at=x; peakAir=air; peakDrag=drag; peakRim=rim }
      reaction=Math.max(reaction,R)
      airPeak=Math.max(airPeak,air)
      pressurePeak=Math.max(pressurePeak,deficit)
      work+=dx*(R+previousR)/2
      const flow = B*Math.sqrt(deficit)+k*deficit
      if(i && !opt.noAir) residual=Math.max(residual,Math.abs(deficit*(V+dV)-old*V-p0*(dV-dt*flow)))
      if(trace) trace.push({x,t,v,a,deficit,air,drag,rim,force,R,gap,flow:flow*1e3,line:force/grip})
      previousX=x; previousR=R
    }
    return {peak,excess:peak-s.load*g,reaction,threshold,cross,crossTime,moved:Number(cross!==null),
      line:peak/grip,grip,at,work,pressurePeak,airPeak,peakAir,peakDrag,peakRim,area:A,
      equivalentArea,seconds:duration+setup,residual,trace}
  }
  return {area,flat,direct,midpoint,envelope,equivalent,pressure,motion,run,spec,g}
})
