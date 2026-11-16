import {resolve} from 'node:path';

/** 首屏只沿静态 import 计算，动态模块在真实调用时才计入。 */
export function initialOutputs(metafile,entry){
  const outputs=new Map(Object.entries(metafile.outputs).map(([path,output])=>[resolve(path),output]));
  const initial=new Set();
  function visit(path){
    const file=resolve(path);if(initial.has(file))return;initial.add(file);
    for(const dependency of outputs.get(file)?.imports??[])
      if(!dependency.external&&dependency.kind==='import-statement')visit(dependency.path);
  }
  visit(entry);return initial;
}

/** 以最终输出贡献判断依赖，忽略只被解析但已被裁剪的输入文件。 */
export function contributingInputs(outputs){
  return Object.values(outputs).flatMap(output=>Object.entries(output.inputs)
    .filter(([,input])=>input.bytesInOutput>0).map(([path,input])=>({path,bytesInOutput:input.bytesInOutput})));
}
