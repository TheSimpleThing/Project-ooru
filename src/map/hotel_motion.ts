import * as T from 'three/webgpu';
import { beverage, type Dish } from './hotel_kaveri';

const ease = T.MathUtils.smoothstep;
const up = new T.Vector3(0,1,0);

// All targets are in the stand's local frame, independent of map rotation.
export function diningShot(root:T.Group, serving:T.Mesh, item:Dish|'Water', face:number) {
  const model=root.parent!;
  const head=root.getObjectByName('Head')!;
  const arm=root.getObjectByName('Arm_-1')!;
  const skin=root.getObjectByName('Arm_-1_1') as T.Mesh<T.BufferGeometry,T.Material>;
  const originalHead=head.quaternion.clone(), originalArm=arm.quaternion.clone();
  const drink=item==='Water'||beverage(item);
  const fill=item==='Water' ? .95 : 0;
  const duration=fill+(drink ? 3.1 : 4.4);
  const forward=new T.Vector3(Math.sin(face),0,Math.cos(face));
  const side=new T.Vector3(-forward.z,0,forward.x);
  const local=(o:T.Object3D,p=new T.Vector3())=>model.worldToLocal(o.localToWorld(p));
  const start=local(serving);
  const props=new T.Group();
  model.add(props);
  const originalGeometry=serving.geometry;
  const temporary:T.BufferGeometry[]=[];
  const materials:T.Material[]=[];
  function part(geometry:T.BufferGeometry,material:T.Material) {
    temporary.push(geometry);
    const m=new T.Mesh(geometry,material);
    props.add(m);
    return m;
  }
  function paint(color:number) {
    const m=new T.MeshStandardMaterial({color,roughness:.8});
    materials.push(m);
    return m;
  }
  // Leave the saucer on the table when the tumbler rises.
  function cupSection(top:boolean) {
    const index=originalGeometry.index!, y=originalGeometry.attributes.position;
    const kept:number[]=[];
    for(let i=0;i<index.count;i+=3) {
      if (fill && top && [0,1,2].every(j=>Math.abs(y.getY(index.getX(i+j))-.158)<.00001)) continue;
      if ((y.getY(index.getX(i))>.0215)===top)
        kept.push(index.getX(i),index.getX(i+1),index.getX(i+2));
    }
    return originalGeometry.clone().setIndex(kept);
  }
  if(drink) {
    serving.geometry=cupSection(false);
    temporary.push(serving.geometry);
  }
  const bite = drink ? part(cupSection(true),serving.material as T.Material)
    : part(new T.SphereGeometry(.052,10,7),paint(item==='Idli'?0xffedc7:0xe6a34b));
  const stream=fill ? part(new T.CylinderGeometry(.009,.012,1,8),paint(0x87dbed)) : undefined;
  if(stream) {
    stream.position.copy(start).addScaledVector(forward,.073).y=.83;
    stream.rotation.set(1.24,face,0,'YXZ');
    stream.scale.y=.157;
  }

  // The original character has one rigid arm. Retain its sleeve and use
  // an elbow and wrist for the reach, pickup and return to the plate.
  skin.visible=false;
  const forearm=part(new T.CapsuleGeometry(.061,1,4,10),skin.material);
  const hand=part(new T.SphereGeometry(.079,12,8),skin.material);
  const shoulder=local(arm);
  const rest=shoulder.clone().addScaledVector(side,.1).addScaledVector(forward,.21);
  rest.y-=.19;
  const pickup=start.clone().addScaledVector(side,.083);
  pickup.y+=drink?.04:.13;
  const toLocal = model.getWorldQuaternion(new T.Quaternion()).invert()
    .multiply(arm.parent!.getWorldQuaternion(new T.Quaternion())).invert();
  function pose(t:number) {
    const clock=Math.max(0,t-fill);
    const cycle=drink?clock/3.1:Math.min(1.999,clock/2.2)%1;
    const reach=ease(cycle,0,.2)-ease(cycle,.81,1);
    const lift=ease(cycle,.21,.47)-ease(cycle,.67,.82);
    const swallow=ease(cycle,.46,.56)-ease(cycle,.62,.72);
    head.rotation.x=.025+.16*(reach-lift)+(drink?-.14:.045)*swallow;
    head.rotation.y=-.1*reach;
    const lip=local(head,new T.Vector3(-.04,.17,.365));
    const tip=lip.clone().addScaledVector(forward,drink?.035:.002);
    const tilt=drink ? -.12*lift-.62*swallow : 0;
    bite.rotation.set(tilt,face,0,'YXZ');
    const anchor=tip.clone();
    if(drink) {
      bite.scale.setScalar(1.25);
      anchor.sub(new T.Vector3(0,.16,-.061).multiplyScalar(bite.scale.x).applyQuaternion(bite.quaternion));
    }
    bite.position.copy(start);
    if(!drink) bite.position.y+=.095;
    bite.position.lerp(anchor,lift);
    bite.visible=drink || (cycle>.2 && cycle<.55);
    if(stream) {
      stream.visible=t>.08 && t<.89;
      const geometry=bite.geometry;
      const surface=geometry.attributes.position;
      // The upper blue disc is the surface of the water in the tumbler.
      const level=.046+.112*ease(t,.08,.89);
      const colour=geometry.attributes.color;
      for (let i=0;i<surface.count;i++) {
        if (colour.getZ(i)>colour.getX(i)+.1) surface.setY(i,level);
      }
      surface.needsUpdate=true;
    }
    const grip=bite.position.clone().addScaledVector(side,.075);
    if (drink) grip.add(new T.Vector3(0,.04,.01).applyQuaternion(bite.quaternion));
    else grip.y-=.02;
    const wrist=rest.clone().lerp(pickup,reach).lerp(grip,lift);
    hand.position.copy(wrist);
    const line=wrist.clone().sub(shoulder);
    const len=line.length();
    line.normalize();
    const pole=side.clone().multiplyScalar(.45).addScaledVector(up,-1);
    pole.addScaledVector(line,-line.dot(pole)).normalize();
    const elbow=shoulder.clone().lerp(wrist,.48)
      .addScaledVector(pole,Math.sqrt(Math.max(.004,.24**2-(len*.48)**2)));
    const direction=elbow.clone().sub(shoulder).applyQuaternion(toLocal).normalize();
    arm.quaternion.setFromUnitVectors(new T.Vector3(-.09,-.19,0).normalize(),direction);
    forearm.position.copy(elbow).lerp(wrist,.5);
    forearm.scale.y=wrist.distanceTo(elbow);
    forearm.quaternion.setFromUnitVectors(up,wrist.clone().sub(elbow).normalize());
  }
  pose(0);
  return {
    pose,duration,consumeAt:fill+(drink?1.7:1.18),
    dispose() {
      arm.quaternion.copy(originalArm);
      head.quaternion.copy(originalHead);
      skin.visible=true;
      serving.geometry=originalGeometry;
      props.removeFromParent();
      temporary.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
    },
  };
}
