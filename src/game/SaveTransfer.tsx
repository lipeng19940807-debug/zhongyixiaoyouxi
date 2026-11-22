import {useRef,useState} from 'react';
import {DownloadSimple,UploadSimple,Archive} from '@phosphor-icons/react';
import {restoreSave,type Game} from './model';
export function downloadSave(game:Game){
 const raw=JSON.stringify(game,null,2),url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),link=document.createElement('a');
 link.href=url;link.download='中医练习生-第'+game.day+'日-'+Date.now()+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export default function SaveTransfer({game,onRestore}:{game:Game;onRestore:(game:Game)=>void}){
 const file=useRef<HTMLInputElement>(null),[message,setMessage]=useState('');
 return <section className="save-transfer"><h4><Archive size={20}/>保管医馆记录</h4><p>进度保存在本机。换设备或进入 TapTap 测试地址时，可导出文件再导入。尚未连接云端同步。</p><div><button className="game-button secondary" onClick={()=>{downloadSave(game);setMessage('已请求导出，请在下载记录中确认文件。');}}><DownloadSimple size={19}/>导出存档</button><button className="game-button secondary" onClick={()=>file.current?.click()}><UploadSimple size={19}/>导入存档</button></div><input ref={file} hidden type="file" accept="application/json,.json" aria-label="选择医馆存档文件" onChange={async event=>{const input=event.currentTarget,chosen=input.files?.[0];input.value='';if(!chosen)return;if(chosen.size>10*1024*1024){setMessage('文件超过10MB，请选择医馆导出的JSON记录。');return;}try{const imported=restoreSave(await chosen.text());if(!imported){setMessage('这份记录未能通过校验，当前医馆没有改变。');return;}setMessage('记录校验通过，请核对接下来的载入确认。');onRestore(imported);}catch{setMessage('文件未能读取，当前医馆没有改变。');}}}/><small role="status">{message}</small></section>;
}
