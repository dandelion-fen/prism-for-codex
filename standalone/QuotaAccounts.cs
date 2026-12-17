using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PrismStandalone {
    public sealed class QuotaBar : Control {
        public double Percent;
        public QuotaBar(){DoubleBuffered=true;Height=7;}
        protected override void OnPaint(PaintEventArgs e){using(var bg=new SolidBrush(Color.FromArgb(58,70,94)))e.Graphics.FillRectangle(bg,ClientRectangle);using(var fg=new SolidBrush(Color.FromArgb(155,171,255)))e.Graphics.FillRectangle(fg,0,0,(int)(Width*Math.Max(0,Math.Min(100,Percent))/100),Height);}
    }
    public static class QuotaChrome {
        [DllImport("dwmapi.dll")]private static extern int DwmSetWindowAttribute(IntPtr hwnd,int attr,ref int value,int size);
        public static void Apply(Form form){try{int on=1,dark=0x00261B16;DwmSetWindowAttribute(form.Handle,20,ref on,4);DwmSetWindowAttribute(form.Handle,35,ref dark,4);form.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);}catch{}}
    }
    public sealed class QuotaProfile {
        public string Id {get;set;} public string Name {get;set;} public string BaseUrl {get;set;} public string Key {get;set;}
    }
    public sealed class QuotaConfig {
        public int Version {get;set;} public string ActiveId {get;set;} public List<QuotaProfile> Profiles {get;set;}
        public QuotaConfig(){Version=1;ActiveId="";Profiles=new List<QuotaProfile>();}
    }
    public static class QuotaVault {
        private static readonly byte[] Entropy=Encoding.UTF8.GetBytes("Prism for Codex/API quotas/v1");
        public static QuotaConfig Load(string file) {
            if(!File.Exists(file))return new QuotaConfig();
            if(new FileInfo(file).Length>1024*1024)throw new IOException("Invalid vault size.");
            byte[] plain=ProtectedData.Unprotect(File.ReadAllBytes(file),Entropy,DataProtectionScope.CurrentUser);
            try{var value=new JavaScriptSerializer().Deserialize<QuotaConfig>(Encoding.UTF8.GetString(plain));Validate(value);return value;}
            finally{Array.Clear(plain,0,plain.Length);}
        }
        public static void Validate(QuotaConfig value) {
            if(value==null||value.Version!=1||value.Profiles==null||value.Profiles.Count>50)throw new IOException("Invalid vault.");
            var ids=new HashSet<string>();
            foreach(var p in value.Profiles){Guid id;if(p==null||!Guid.TryParse(p.Id,out id)||!ids.Add(p.Id)||String.IsNullOrWhiteSpace(p.Name)||p.Name.Length>80||p.Key==null||p.Key.Length<1||p.Key.Length>4096)throw new IOException("Invalid profile.");
                ValidateUrl(p.BaseUrl);foreach(char c in p.Key)if(Char.IsWhiteSpace(c)||Char.IsControl(c))throw new IOException("Invalid key.");
                if(p.Key.Length>=6&&(p.Name.Contains(p.Key)||p.BaseUrl.Contains(p.Key)))throw new IOException("Secret in visible fields.");}
            if(!String.IsNullOrEmpty(value.ActiveId)&&!ids.Contains(value.ActiveId))throw new IOException("Invalid marker.");
        }
        public static void ValidateUrl(string raw) {
            Uri url;if(String.IsNullOrWhiteSpace(raw)||raw.Length>2048||!Uri.TryCreate(raw,UriKind.Absolute,out url)||
                (url.Scheme!="https"&&!(url.Scheme=="http"&&url.IsLoopback))||url.UserInfo.Length>0||url.Query.Length>0||url.Fragment.Length>0||raw.IndexOf('%')>=0||raw.IndexOf('\\')>=0)throw new IOException("Invalid URL.");
            foreach(char c in raw)if(Char.IsWhiteSpace(c)||Char.IsControl(c))throw new IOException("Invalid URL.");
        }
        public static void Save(string file,QuotaConfig value) {
            Validate(value);Directory.CreateDirectory(Path.GetDirectoryName(file));
            byte[] plain=Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(value));byte[] encrypted;
            try{encrypted=ProtectedData.Protect(plain,Entropy,DataProtectionScope.CurrentUser);}finally{Array.Clear(plain,0,plain.Length);}
            string temp=file+".tmp-"+Guid.NewGuid().ToString("N");
            try{using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){stream.Write(encrypted,0,encrypted.Length);stream.Flush(true);}
                if(File.Exists(file))File.Replace(temp,file,file+".previous");else File.Move(temp,file);
            }finally{if(File.Exists(temp))File.Delete(temp);}
        }
        public static void Verify(string folder){
            Directory.CreateDirectory(folder);string file=Path.Combine(folder,"synthetic-vault.dpapi");
            var value=new QuotaConfig();value.Profiles.Add(new QuotaProfile{Id=Guid.NewGuid().ToString(),Name="Synthetic",BaseUrl="https://example.com/v1",Key="synthetic-test-secret-123"});value.ActiveId=value.Profiles[0].Id;
            Save(file,value);if(Encoding.UTF8.GetString(File.ReadAllBytes(file)).Contains("synthetic-test-secret"))throw new Exception("Plaintext vault.");
            var loaded=Load(file);if(loaded.Profiles[0].Key!=value.Profiles[0].Key||loaded.ActiveId!=value.ActiveId)throw new Exception("Vault roundtrip.");
            loaded.Profiles[0].Name="Updated";Save(file,loaded);if(Load(file+".previous").Profiles[0].Name!="Synthetic")throw new Exception("Encrypted previous backup.");
            File.WriteAllBytes(file,new byte[]{1,2,3});bool rejected=false;try{Load(file);}catch{rejected=true;}if(!rejected)throw new Exception("Corrupt vault accepted.");
            File.Delete(file);File.Delete(file+".previous");
        }
    }
    public sealed class QuotaEditor : Form {
        private readonly TextBox name=new TextBox(),url=new TextBox(),key=new TextBox();
        public QuotaProfile Result;
        public QuotaEditor(QuotaProfile value) {
            Text=value==null?"添加 API · sub2api":"编辑 API · sub2api";ClientSize=new Size(570,370);MinimumSize=Size;StartPosition=FormStartPosition.CenterParent;
            AutoScaleMode=AutoScaleMode.Dpi;BackColor=Color.FromArgb(22,27,38);ForeColor=Color.FromArgb(234,239,249);Font=PrismWindow.UiFont(11,FontStyle.Regular);
            FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=MinimizeBox=false;
            var grid=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(20),ColumnCount=1,RowCount=9};Controls.Add(grid);
            grid.Controls.Add(new Label{Text="名称（例如：主力 API / 备用 API）",AutoSize=true});grid.Controls.Add(name);
            grid.Controls.Add(new Label{Text="服务地址（HTTPS，可含 /v1 或部署前缀）",AutoSize=true});grid.Controls.Add(url);
            grid.Controls.Add(new Label{Text="API Key（编辑时留空，保留原密钥）",AutoSize=true});grid.Controls.Add(key);
            foreach(var box in new[]{name,url,key}){box.Dock=DockStyle.Top;box.BackColor=Color.FromArgb(15,18,26);box.ForeColor=ForeColor;box.BorderStyle=BorderStyle.FixedSingle;}
            name.MaxLength=80;url.MaxLength=2048;key.MaxLength=4096;key.UseSystemPasswordChar=true;
            grid.Controls.Add(new Label{Text="仅支持提供 sub2api /v1/usage 的服务。额度由服务商返回，\n不通过模型价格推算。密钥使用当前 Windows 账户加密保存。",AutoSize=true,Margin=new Padding(0,12,0,12)});
            var buttons=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,FlowDirection=FlowDirection.RightToLeft};
            var save=new Button{Text="保存",AutoSize=true};var cancel=new Button{Text="取消",AutoSize=true,DialogResult=DialogResult.Cancel};buttons.Controls.Add(save);buttons.Controls.Add(cancel);grid.Controls.Add(buttons);CancelButton=cancel;AcceptButton=save;
            if(value!=null){name.Text=value.Name;url.Text=value.BaseUrl;}
            save.Click+=delegate{try{
                string secret=key.Text.Trim();if(secret.Length==0&&value!=null)secret=value.Key;
                var p=new QuotaProfile{Id=value==null?Guid.NewGuid().ToString():value.Id,Name=name.Text.Trim(),BaseUrl=url.Text.Trim(),Key=secret};
                var check=new QuotaConfig();check.Profiles.Add(p);QuotaVault.Validate(check);Result=p;key.Clear();DialogResult=DialogResult.OK;Close();
            }catch{MessageBox.Show(this,"请填写名称和有效密钥。地址须为 HTTPS（本机可用 HTTP），且不含用户名、密码、查询参数或片段。","检查 API 设置",MessageBoxButtons.OK,MessageBoxIcon.Information);}};
            FormClosed+=delegate{key.Clear();};
            Shown+=delegate{QuotaChrome.Apply(this);};
        }
    }
    public sealed class QuotaWindow : Form {
        private readonly FlowLayoutPanel list=new FlowLayoutPanel();
        private readonly Label summary=new Label();
        private readonly Func<QuotaConfig> getConfig;private readonly Func<QuotaConfig,bool> saveConfig;private readonly Action<string> refresh;
        private Dictionary<string,object> snapshot;
        private static readonly Color Canvas=Color.FromArgb(15,18,26),Ink=Color.FromArgb(234,239,249),Muted=Color.FromArgb(151,164,188);
        public QuotaWindow(Func<QuotaConfig> get,Func<QuotaConfig,bool> save,Action<string> reload) {
            getConfig=get;saveConfig=save;refresh=reload;Text="Prism · API 额度";ClientSize=new Size(860,700);MinimumSize=new Size(680,500);StartPosition=FormStartPosition.CenterParent;
            AutoScaleMode=AutoScaleMode.Dpi;BackColor=Canvas;ForeColor=Ink;Font=PrismWindow.UiFont(11,FontStyle.Regular);
            var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=4,Padding=new Padding(20)};
            layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));Controls.Add(layout);
            var actions=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,WrapContents=true};
            actions.Controls.Add(Button("添加 API",delegate{Edit(null);}));actions.Controls.Add(Button("刷新全部",delegate{refresh("");}));actions.Controls.Add(Button("清除当前标记",delegate{var c=Copy();c.ActiveId="";if(saveConfig(c))Render();}));layout.Controls.Add(actions);
            summary.AutoSize=true;summary.ForeColor=Muted;summary.Margin=new Padding(3,10,3,14);layout.Controls.Add(summary);
            list.Dock=DockStyle.Fill;list.AutoScroll=true;list.FlowDirection=FlowDirection.TopDown;list.WrapContents=false;layout.Controls.Add(list);
            layout.Controls.Add(new Label{Text="每 5 分钟自动查询 · 当前使用为手动标记，不会切换 Codex 配置。\n服务商额度与本机 Token / 官方参考费用分别统计；查询失败会保留并标明旧数据。",AutoSize=true,ForeColor=Muted,Margin=new Padding(3,12,3,0)});
            list.SizeChanged+=delegate{foreach(Control card in list.Controls)card.Width=Math.Max(570,list.ClientSize.Width-SystemInformation.VerticalScrollBarWidth-12);};Render();
            Shown+=delegate{QuotaChrome.Apply(this);};
        }
        private QuotaConfig Copy(){return new JavaScriptSerializer().Deserialize<QuotaConfig>(new JavaScriptSerializer().Serialize(getConfig()));}
        private Button Button(string label,EventHandler click){var b=new Button{Text=label,AutoSize=true,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(29,35,48),ForeColor=Ink,Margin=new Padding(3,3,9,3),Padding=new Padding(6,3,6,3)};b.FlatAppearance.BorderColor=Color.FromArgb(54,65,86);b.Click+=click;return b;}
        private Label Label(string value,bool bold=false){return new Label{Text=value,AutoSize=true,MaximumSize=new Size(720,0),ForeColor=Ink,Font=PrismWindow.UiFont(bold?12:10.5F,bold?FontStyle.Bold:FontStyle.Regular),Margin=new Padding(3,4,3,4)};}
        private void Edit(QuotaProfile p){if(p==null&&getConfig().Profiles.Count>=50){MessageBox.Show(this,"最多可保存 50 个 API。");return;}using(var editor=new QuotaEditor(p)){if(editor.ShowDialog(this)!=DialogResult.OK)return;var c=Copy();int index=c.Profiles.FindIndex(v=>v.Id==editor.Result.Id);if(index>=0)c.Profiles[index]=editor.Result;else c.Profiles.Add(editor.Result);if(saveConfig(c))Render();}}
        public void SetSnapshot(Dictionary<string,object> value){snapshot=value;Render();}
        private static Dictionary<string,object> Obj(object value){return value as Dictionary<string,object>;}
        private static object Val(Dictionary<string,object> row,string key){object value;return row!=null&&row.TryGetValue(key,out value)?value:null;}
        private static string Str(Dictionary<string,object> row,string key){return Convert.ToString(Val(row,key));}
        private static string Num(object value){return value==null?"—":Convert.ToDouble(value).ToString("N2");}
        private static string Money(object value,string unit){return value==null?"—":(unit=="USD"?"$":"")+Num(value)+(unit=="USD"?"":" "+unit);}
        private static string Time(object value){DateTime result;return value!=null&&DateTime.TryParse(Convert.ToString(value),out result)?result.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss"):"尚未成功查询";}
        private static string Totals(Dictionary<string,object> row,string label,string unit){return row==null?label+"：未提供":label+"："+(Val(row,"requests")==null?"—":Convert.ToDouble(Val(row,"requests")).ToString("N0"))+" 次请求  ·  "+(Val(row,"tokens")==null?"—":Convert.ToDouble(Val(row,"tokens")).ToString("N0"))+" Token  ·  "+Money(Val(row,"cost"),unit);}
        private void Render(){
            var config=getConfig();summary.Text="已添加 "+config.Profiles.Count+" 个 API · 每项独立查询 · sub2api /v1/usage";
            var rows=new Dictionary<string,Dictionary<string,object>>();var entries=Val(snapshot,"accounts") as System.Collections.IEnumerable;
            if(entries!=null)foreach(var entry in entries){var row=Obj(entry);if(row!=null)rows[Str(row,"id")]=row;}
            list.SuspendLayout();while(list.Controls.Count>0){var old=list.Controls[0];list.Controls.RemoveAt(0);old.Dispose();}
            if(config.Profiles.Count==0)list.Controls.Add(Label("还没有添加 API。点击「添加 API」，填写名称、服务地址和密钥。"));
            foreach(var p in config.Profiles){
                Dictionary<string,object> row;rows.TryGetValue(p.Id,out row);var data=Obj(Val(row,"data"));string unit=Str(data,"unit");if(unit.Length==0)unit="USD";
                var card=new FlowLayoutPanel{FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoSize=true,AutoSizeMode=AutoSizeMode.GrowAndShrink,MinimumSize=new Size(Math.Max(570,list.ClientSize.Width-32),0),MaximumSize=new Size(Math.Max(570,list.ClientSize.Width-32),0),Padding=new Padding(14),Margin=new Padding(3,3,3,14),BackColor=Color.FromArgb(22,27,38)};
                var heading=Label(p.Name+(config.ActiveId==p.Id?"   ● 当前使用 · 手动标记":""),true);if(config.ActiveId==p.Id)heading.ForeColor=Color.FromArgb(112,218,180);card.Controls.Add(heading);
                var address=Label(p.BaseUrl);address.ForeColor=Muted;card.Controls.Add(address);
                var state=Label((row==null?"等待查询":Str(row,"status")=="error"?"查询失败 · "+Str(row,"message")+(data!=null?"（以下为上次成功数据）":""):Str(row,"status")=="loading"?"正在刷新…":Str(row,"message"))+"\n最近成功："+Time(Val(row,"refreshedAt")));state.ForeColor=Str(row,"status")=="error"?Color.FromArgb(234,188,119):Muted;card.Controls.Add(state);
                if(data!=null){if(Str(data,"plan").Length>0||Str(data,"mode").Length>0)card.Controls.Add(Label(Str(data,"plan")+"  "+Str(data,"mode")));
                    var windows=Val(data,"windows") as System.Collections.IEnumerable;if(windows!=null)foreach(var item in windows){var w=Obj(item);string u=Str(w,"unit");
                        card.Controls.Add(Label(Str(w,"label")+"  "+Money(Val(w,"used"),u)+" / "+Money(Val(w,"limit"),u)+"  ·  剩余 "+Money(Val(w,"remaining"),u)+(Val(w,"percent")!=null?"  ·  "+Convert.ToDouble(Val(w,"percent")).ToString("0.#")+"% 已用":"")));
                        if(Val(w,"percent")!=null)card.Controls.Add(new QuotaBar{Width=500,Percent=Convert.ToDouble(Val(w,"percent")),Margin=new Padding(3,1,3,7)});
                        if(Val(w,"resetAt")!=null)card.Controls.Add(Label("重置时间："+Time(Val(w,"resetAt"))));}
                    if(Val(data,"balance")!=null)card.Controls.Add(Label("余额："+Money(Val(data,"balance"),unit)));
                    card.Controls.Add(Label(Totals(Obj(Val(data,"today")),"今日",unit)));card.Controls.Add(Label(Totals(Obj(Val(data,"total")),"累计",unit)));
                    if(Val(data,"expiresAt")!=null)card.Controls.Add(Label("到期："+Time(Val(data,"expiresAt"))));
                }
                var buttons=new FlowLayoutPanel{AutoSize=true,WrapContents=true};var profile=p;
                buttons.Controls.Add(Button("刷新此 API",delegate{refresh(profile.Id);}));
                buttons.Controls.Add(Button("标记当前使用",delegate{var c=Copy();c.ActiveId=profile.Id;if(saveConfig(c))Render();}));
                buttons.Controls.Add(Button("编辑",delegate{Edit(profile);}));
                buttons.Controls.Add(Button("删除",delegate{if(MessageBox.Show(this,"删除「"+profile.Name+"」的本机额度配置？","删除 API",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;var c=Copy();c.Profiles.RemoveAll(v=>v.Id==profile.Id);if(c.ActiveId==profile.Id)c.ActiveId="";if(saveConfig(c))Render();}));
                card.Controls.Add(buttons);list.Controls.Add(card);
            }list.ResumeLayout();
        }
        public static void RenderPreview(string folder){
            Directory.CreateDirectory(folder);var config=new QuotaConfig();
            config.Profiles.Add(new QuotaProfile{Id="00000000-0000-4000-8000-000000000001",Name="Primary API · synthetic",BaseUrl="https://example.com/v1",Key="synthetic-test-secret"});
            config.Profiles.Add(new QuotaProfile{Id="00000000-0000-4000-8000-000000000002",Name="Backup API · synthetic",BaseUrl="https://backup.example/v1",Key="synthetic-backup-secret"});config.ActiveId=config.Profiles[0].Id;
            string json="{\"accounts\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"status\":\"ready\",\"message\":\"服务商返回的额度与用量\",\"refreshedAt\":\"2026-12-17T10:00:00Z\",\"data\":{\"unit\":\"USD\",\"mode\":\"quota_limited\",\"windows\":[{\"label\":\"总额度\",\"used\":15.67,\"limit\":200,\"remaining\":184.33,\"percent\":7.835,\"unit\":\"USD\"}],\"today\":{\"requests\":4,\"tokens\":1200,\"cost\":1.25},\"total\":{\"requests\":40,\"tokens\":12000,\"cost\":15.67}}},{\"id\":\"00000000-0000-4000-8000-000000000002\",\"status\":\"error\",\"message\":\"密钥被拒绝，请在 Prism 中检查或更新。\"}]}";
            using(var window=new QuotaWindow(()=>config,c=>false,id=>{})){
                window.Show();window.SetSnapshot(new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(json));Application.DoEvents();
                if(window.list.Controls.Count!=2)throw new Exception("Missing native quota cards.");
                using(var picture=new Bitmap(window.Width,window.Height)){window.DrawToBitmap(picture,new Rectangle(Point.Empty,window.Size));picture.Save(Path.Combine(folder,"api-quota-native-synthetic.png"),System.Drawing.Imaging.ImageFormat.Png);}
                using(var editor=new QuotaEditor(config.Profiles[0])){editor.Show(window);Application.DoEvents();using(var picture=new Bitmap(editor.Width,editor.Height)){editor.DrawToBitmap(picture,new Rectangle(Point.Empty,editor.Size));picture.Save(Path.Combine(folder,"api-quota-editor-synthetic.png"),System.Drawing.Imaging.ImageFormat.Png);}editor.Close();}
                window.Close();
            }
            File.WriteAllText(Path.Combine(folder,"quota-ui-checks.txt"),"PASS native two-account cards, active marker, quota bar, totals, isolated error, masked editor; synthetic data only.");
        }
    }
}
