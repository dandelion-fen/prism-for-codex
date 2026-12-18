using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Windows.Forms;
using System.Web.Script.Serialization;

namespace PrismStandalone {
    public sealed class MaintenanceWindow : Form {
        private readonly Action<object> send;
        private readonly Func<Process> getBackend;
        private readonly Label status=new Label(),sampleStatus=new Label();
        private readonly TextBox details=new TextBox();
        private readonly ListView list=new ListView();
        private readonly PrismAction restoreButton,sampleButton;
        private readonly System.Windows.Forms.Timer sampleTimer=new System.Windows.Forms.Timer();
        private readonly List<Dictionary<string,object>> samples=new List<Dictionary<string,object>>();
        private Dictionary<string,object> report,preview,samplingReport;
        private readonly Stopwatch elapsed=new Stopwatch();
        private double baselineCpu;private bool baselineValid;
        private string requestedBackup="",previewRequestId="";
        private static readonly Color Canvas=Color.FromArgb(15,18,26),Ink=Color.FromArgb(234,239,249),Muted=Color.FromArgb(151,164,188);
        public MaintenanceWindow(Action<object> dispatch,Func<Process> backend,string installation) {
            send=dispatch;getBackend=backend;Text="Prism · 维护中心";ClientSize=new Size(940,750);MinimumSize=new Size(780,640);
            AutoScaleMode=AutoScaleMode.Dpi;StartPosition=FormStartPosition.CenterParent;BackColor=Canvas;ForeColor=Ink;Font=PrismWindow.UiFont(12,FontStyle.Regular);
            try{Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);}catch{}
            var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=8,Padding=new Padding(24)};
            layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
            for(int i=0;i<8;i++)layout.RowStyles.Add(new RowStyle(i==3||i==5?SizeType.Percent:SizeType.AutoSize,i==3?40:i==5?60:0));Controls.Add(layout);
            layout.Controls.Add(new Label{Text="维护中心 · 诊断与备份",AutoSize=true,Font=PrismWindow.UiFont(24,FontStyle.Bold),ForeColor=Ink,Margin=new Padding(0,0,0,8)});
            var location=new TextBox{Text="Prism "+PrismWindow.Version+"  ·  "+installation,ReadOnly=true,BorderStyle=BorderStyle.None,BackColor=Canvas,ForeColor=Muted,Dock=DockStyle.Fill,TabStop=false};layout.Controls.Add(location);
            var actions=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true};
            actions.Controls.Add(Button("刷新诊断",delegate{Request("maintenance-status");}));
            sampleButton=Button("采样 30 秒",delegate{if(sampleTimer.Enabled){StopSample(true);return;}StartSample();});actions.Controls.Add(sampleButton);
            actions.Controls.Add(Button("导出诊断报告",delegate{Export();}));layout.Controls.Add(actions);
            details.Multiline=true;details.ReadOnly=true;details.Dock=DockStyle.Fill;details.ScrollBars=ScrollBars.Vertical;details.BackColor=Color.FromArgb(22,27,38);details.ForeColor=Ink;details.BorderStyle=BorderStyle.FixedSingle;details.Font=PrismWindow.UiFont(12,FontStyle.Regular);layout.Controls.Add(details);
            var backupActions=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true};
            backupActions.Controls.Add(Button("刷新备份列表",delegate{ClearPreview();Request("backup-list");}));
            backupActions.Controls.Add(Button("预览所选备份",delegate{PreviewSelected();}));
            restoreButton=Button("确认合并恢复",delegate{ConfirmRestore();});restoreButton.Enabled=false;backupActions.Controls.Add(restoreButton);layout.Controls.Add(backupActions);
            list.Dock=DockStyle.Fill;list.View=View.Details;list.FullRowSelect=true;list.MultiSelect=false;list.HideSelection=false;list.BackColor=Color.FromArgb(22,27,38);list.ForeColor=Ink;
            list.Columns.Add("备份类型 / 时间",260);list.Columns.Add("记录数",95);list.Columns.Add("Token 总量",145);list.Columns.Add("日期范围",230);list.Columns.Add("状态",80);
            list.SelectedIndexChanged+=delegate{ClearPreview();};layout.Controls.Add(list);
            status.AutoSize=true;status.MaximumSize=new Size(840,0);status.ForeColor=Muted;status.Margin=new Padding(0,10,0,6);status.Text="选择备份后先预览；确认只补充缺失记录，保留当前较新用量。";layout.Controls.Add(status);
            sampleStatus.AutoSize=true;sampleStatus.MaximumSize=new Size(840,0);sampleStatus.ForeColor=Muted;sampleStatus.Text="诊断不含聊天、密钥、账户地址或用量金额。CPU 采样仅涵盖 Prism 原生/后台；Codex 渲染和 GPU 需另外对比。";layout.Controls.Add(sampleStatus);
            sampleTimer.Interval=1000;sampleTimer.Tick+=delegate{TakeSample();if(!sampleTimer.Enabled)return;if(elapsed.Elapsed.TotalSeconds>=30)StopSample(false);else sampleStatus.Text="正在采样 "+(int)elapsed.Elapsed.TotalSeconds+" / 30 秒；可取消，关闭窗口会停止。";};
            Shown+=delegate{QuotaChrome.Apply(this);Request("maintenance-status");Request("backup-list");};
        }
        private PrismAction Button(string label,EventHandler action){var b=new PrismAction{Text=label,Width=142,Height=36,BackColor=Canvas,Margin=new Padding(0,8,10,8)};b.Click+=action;return b;}
        private void Request(string action){send(new Dictionary<string,object>{{"action",action}});}
        private static object Val(Dictionary<string,object> d,string key){object v;return d!=null&&d.TryGetValue(key,out v)?v:null;}
        private static string Str(Dictionary<string,object> d,string key){return Convert.ToString(Val(d,key));}
        private static string Number(Dictionary<string,object> d,string key){var v=Val(d,key);return v==null?"—":Convert.ToDouble(v).ToString("N0");}
        private void ClearPreview(){preview=null;requestedBackup="";previewRequestId="";restoreButton.Enabled=false;}
        private void PreviewSelected(){ClearPreview();if(list.SelectedItems.Count!=1||!(list.SelectedItems[0].Tag is string)){status.Text="请选择校验有效的备份。";return;}
            requestedBackup=(string)list.SelectedItems[0].Tag;previewRequestId=Guid.NewGuid().ToString("N");
            send(new Dictionary<string,object>{{"action","backup-preview"},{"name",requestedBackup},{"requestId",previewRequestId}});status.Text="正在生成预览，尚未修改账本…";}
        private void ConfirmRestore(){if(preview==null)return;var token=Str(preview,"token");
            if(MessageBox.Show(this,"只补充缺失记录，保留当前较新用量；重复与冲突不会导入。恢复前自动保存检查点。\n\n新增 "+Number(preview,"added")+" 条 / "+Number(preview,"addedTokens")+" Token\n重复 "+Number(preview,"duplicate")+" 条；冲突待核查 "+Number(preview,"conflicts")+" 条。\n\n是否确认合并？","确认恢复预览",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
            ClearPreview();send(new Dictionary<string,object>{{"action","backup-restore"},{"token",token}});status.Text="正在校验预览并合并…";}
        public void Receive(Dictionary<string,object> value){
            string kind=Str(value,"kind");var incoming=Val(value,"report") as Dictionary<string,object>;
            if(kind=="maintenance-error"){ClearPreview();status.Text=Str(value,"message");return;}
            if(kind=="maintenance-status"&&incoming!=null){report=incoming;RenderReport();return;}
            if(kind=="backup-list"&&incoming!=null){ClearPreview();list.Items.Clear();var entries=Val(incoming,"items") as IEnumerable;
                if(entries!=null)foreach(var entry in entries){var row=entry as Dictionary<string,object>;if(row==null)continue;bool valid=Object.Equals(Val(row,"valid"),true),invalid=Object.Equals(Val(row,"valid"),false);string name=Str(row,"name");
                    string label=name=="usage-v2-previous.json"?"上一份账本":name.StartsWith("usage-v2-")?name.Substring(9,10):name.StartsWith("usage-before-migration-")?"迁移前检查点":"恢复前检查点";
                    var item=new ListViewItem(label+"  "+Str(row,"modifiedAt"));item.SubItems.Add(Number(row,"events"));item.SubItems.Add(Number(row,"tokens"));item.SubItems.Add(Str(row,"firstDate")+" — "+Str(row,"lastDate"));item.SubItems.Add(valid?"有效":invalid?"校验失败":"待预览校验");if(!invalid)item.Tag=name;list.Items.Add(item);}
                status.Text=list.Items.Count+" 份备份（最多列出 100 份）；大列表分批核验，待校验项可选中预览。预览只读，合并保留现有用量。";return;}
            if(kind=="backup-preview"&&incoming!=null){if(Str(value,"requestId")!=previewRequestId||Str(incoming,"name")!=requestedBackup||String.IsNullOrEmpty(requestedBackup))return;
                preview=incoming;restoreButton.Enabled=Convert.ToInt64(Val(incoming,"added")??0)>0;
                status.Text="预览：新增 "+Number(incoming,"added")+" 条 / "+Number(incoming,"addedTokens")+" Token；重复 "+Number(incoming,"duplicate")+" 条，冲突待核查 "+Number(incoming,"conflicts")+" 条。尚未写入，10 分钟有效；账本变化后需重新预览。";return;}
            if(kind=="backup-restored"){ClearPreview();status.Text=Str(value,"message")+" 新增 "+Number(incoming,"addedTokens")+" Token。";}
        }
        private void RenderReport(){if(report==null){details.Text="等待后台诊断…";return;}
            var connection=Val(report,"connection") as Dictionary<string,object>;var scan=Val(report,"scan") as Dictionary<string,object>;
            var quota=Val(report,"quota") as Dictionary<string,object>;var memory=Val(report,"systemMemory") as Dictionary<string,object>;
            var lines=new List<string>{"版本："+Str(report,"version")+"  /  "+Str(report,"platform")+" "+Str(report,"architecture"),
                "连接："+(Object.Equals(Val(connection,"enabled"),true)?"增强启用":"增强暂停")+" · 已连接页面 "+Number(connection,"attachedPages"),
                "最近扫描："+Number(scan,"lastDurationMs")+" ms · "+Str(scan,"lastFinishedAt")+(Object.Equals(Val(scan,"failed"),true)?" · 未完成":""),
                "API 状态："+Number(quota,"accounts")+" 项 · 成功 "+Number(quota,"ready")+" · 错误 "+Number(quota,"errors"),
                "系统内存：共 "+Number(memory,"totalMB")+" MB / OS 空闲 "+Number(memory,"freeMB")+" MB（不是 Windows 可用内存或提交量）"};
            var renderers=Val(report,"renderers") as IEnumerable;if(renderers!=null)foreach(var item in renderers){var row=item as Dictionary<string,object>;lines.Add("Codex 内 Prism：版本 "+Str(row,"version")+" · 根节点 "+Number(row,"roots")+" · 样式 "+Number(row,"styles")+" · "+Str(row,"visibility"));}
            lines.Add("采样仅测 Prism 原生窗口和后台，不含 Codex 渲染/GPU。请结合视觉暂停对比判断卡顿。");details.Text=String.Join(Environment.NewLine+Environment.NewLine,lines);}
        private double Cpu(){double seconds=0;using(var p=Process.GetCurrentProcess()){p.Refresh();seconds+=p.TotalProcessorTime.TotalSeconds;}var backend=getBackend();if(backend==null||backend.HasExited)throw new IOException();backend.Refresh();return seconds+backend.TotalProcessorTime.TotalSeconds;}
        private void StartSample(){samples.Clear();samplingReport=null;try{baselineCpu=Cpu();baselineValid=true;}catch{baselineValid=false;}elapsed.Restart();sampleButton.Text="取消采样";sampleTimer.Start();TakeSample();}
        private void TakeSample(){try{using(var p=Process.GetCurrentProcess()){p.Refresh();var b=getBackend();if(b==null||b.HasExited)throw new IOException();b.Refresh();samples.Add(new Dictionary<string,object>{{"elapsedSeconds",Math.Round(elapsed.Elapsed.TotalSeconds,2)},{"privateCommittedMB",Math.Round((p.PrivateMemorySize64+b.PrivateMemorySize64)/1048576D,2)},{"workingSetMB",Math.Round((p.WorkingSet64+b.WorkingSet64)/1048576D,2)}});}}catch{StopSample(true);}}
        private void StopSample(bool cancelled){sampleTimer.Stop();elapsed.Stop();sampleButton.Text="采样 30 秒";double? cpu=null;try{if(baselineValid&&elapsed.Elapsed.TotalSeconds>0)cpu=Math.Round(Math.Max(0,Cpu()-baselineCpu)/elapsed.Elapsed.TotalSeconds/Environment.ProcessorCount*100,4);}catch{}
            samplingReport=new Dictionary<string,object>{{"cancelled",cancelled},{"durationSeconds",Math.Round(elapsed.Elapsed.TotalSeconds,2)},{"averageMachineCpuPercent",cpu},{"logicalCPUs",Environment.ProcessorCount},{"samples",samples.ToArray()},{"scope","Prism native UI + backend only; excludes Codex renderer/GPU and other applications."}};
            sampleStatus.Text=(cancelled?"采样已取消":"采样完成")+" · "+elapsed.Elapsed.TotalSeconds.ToString("N1")+" 秒 · 平均整机 CPU "+(cpu.HasValue?cpu.Value.ToString("0.####")+"%":"未知")+"。不含 Codex 渲染/GPU；低占用不能排除视觉开销。";
        }
        private void Export(){if(report==null){status.Text="请先刷新诊断。";return;}if(sampleTimer.Enabled){status.Text="请等待采样结束或先取消，再导出。";return;}
            using(var picker=new SaveFileDialog{Title="保存脱敏诊断报告",Filter="JSON 报告 (*.json)|*.json",FileName="Prism-diagnostics-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+".json",DefaultExt="json",AddExtension=true}){
                if(picker.ShowDialog(this)!=DialogResult.OK)return;try{
                    File.WriteAllText(picker.FileName,ExportJson(),new System.Text.UTF8Encoding(false));status.Text="脱敏报告已保存，请检查后再分享。";}catch{status.Text="报告未保存，请检查所选路径和权限。";}}
        }
        private string ExportJson(){return new JavaScriptSerializer().Serialize(new Dictionary<string,object>{{"schemaVersion",1},{"exportedAt",DateTime.UtcNow.ToString("o")},{"status",report},{"sampling",samplingReport},{"privacy","No keys, chats, account names/addresses, installation paths or usage amounts. Review before sharing."}});}
        protected override void Dispose(bool disposing){if(disposing){sampleTimer.Stop();sampleTimer.Dispose();}base.Dispose(disposing);}
        public static void RenderPreview(string folder){
            Directory.CreateDirectory(folder);using(var window=new MaintenanceWindow(v=>{},()=>null,"SYNTHETIC PORTABLE LOCATION")){
                window.Show();Application.DoEvents();
                var serializer=new JavaScriptSerializer();
                window.Receive(serializer.Deserialize<Dictionary<string,object>>("{\"kind\":\"backup-list\",\"report\":{\"items\":[{\"name\":\"usage-v2-2026-12-17.json\",\"valid\":true,\"events\":120,\"tokens\":123456,\"firstDate\":\"2026-12-01\",\"lastDate\":\"2026-12-17\",\"modifiedAt\":\"2026-12-17T00:00:00Z\"}]}}"));
                window.list.Items[0].Selected=true;window.list.Select();Application.DoEvents();window.PreviewSelected();
                window.Receive(serializer.Deserialize<Dictionary<string,object>>("{\"kind\":\"backup-preview\",\"requestId\":\""+window.previewRequestId+"\",\"report\":{\"name\":\"usage-v2-2026-12-17.json\",\"token\":\"synthetic-preview\",\"added\":2,\"addedTokens\":120,\"duplicate\":118,\"conflicts\":0}}"));
                if(window.list.Items.Count!=1||!window.restoreButton.Enabled)throw new Exception("Maintenance preview state missing.");
                window.Receive(serializer.Deserialize<Dictionary<string,object>>("{\"kind\":\"maintenance-status\",\"report\":{\"version\":\"synthetic\",\"connection\":{\"attachedPages\":1},\"scan\":{\"lastDurationMs\":12},\"scope\":\"SYNTHETIC DATA / NO PERSONAL ACCOUNTS\"}}"));
                Application.DoEvents();using(var image=new Bitmap(window.Width,window.Height)){window.DrawToBitmap(image,new Rectangle(Point.Empty,window.Size));image.Save(Path.Combine(folder,"maintenance-synthetic.png"),ImageFormat.Png);}
                window.Receive(new Dictionary<string,object>{{"kind","maintenance-error"},{"message","预览已失效"}});if(window.restoreButton.Enabled)throw new Exception("Stale preview remains actionable.");
                string json=window.ExportJson();if(json.Contains("SYNTHETIC PORTABLE LOCATION")||json.Contains("synthetic-preview"))throw new Exception("Export leaked local path or backup token.");
                window.StartSample();if(window.sampleTimer.Enabled)throw new Exception("Missing backend must cancel sampling.");
                File.WriteAllText(Path.Combine(folder,"maintenance-checks.txt"),"PASS synthetic backup list, preview confirmation gate, stale-preview invalidation, export privacy and unavailable-backend sample cancellation; no live restore performed.");window.Close();}
        }
        public static void VerifySampling(string folder){
            Directory.CreateDirectory(folder);using(var fixture=Process.GetCurrentProcess())using(var window=new MaintenanceWindow(v=>{},()=>fixture,"SYNTHETIC PRIVATE PATH")){
                window.Show();Application.DoEvents();window.StartSample();
                while(window.sampleTimer.Enabled){Application.DoEvents();System.Threading.Thread.Sleep(20);}
                if(window.samples.Count<25||window.elapsed.Elapsed.TotalSeconds<30||window.elapsed.Elapsed.TotalSeconds>40)throw new Exception("Sampling duration or lifecycle failed.");
                if(!Object.Equals(Val(window.samplingReport,"cancelled"),false)||Val(window.samplingReport,"averageMachineCpuPercent")==null)throw new Exception("Sampling summary missing.");
                window.report=new Dictionary<string,object>{{"version","synthetic"}};var json=window.ExportJson();if(json.Contains("SYNTHETIC PRIVATE PATH"))throw new Exception("Export path disclosure.");
                File.WriteAllText(Path.Combine(folder,"sampling-synthetic.json"),json);window.Close();
            }
            File.WriteAllText(Path.Combine(folder,"sampling-checks.txt"),"PASS native 30-second bounded sampling, automatic timer stop and JSON export; fixture processes only, no personal data.");
        }
    }
}
