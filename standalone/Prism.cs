using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PrismStandalone {
    public sealed class PrismAction : Button {
        public string Glyph="", Subtitle="";
        public bool Primary, Quiet, Tile;
        public float UiScale=1;
        private bool hover, pressed;
        public PrismAction() {
            SetStyle(ControlStyles.UserPaint|ControlStyles.AllPaintingInWmPaint|ControlStyles.OptimizedDoubleBuffer|ControlStyles.ResizeRedraw,true);
            FlatStyle=FlatStyle.Flat;FlatAppearance.BorderSize=0;UseVisualStyleBackColor=false;
            Cursor=Cursors.Hand;BackColor=Color.FromArgb(15,18,26);ForeColor=Color.FromArgb(229,234,244);
        }
        protected override void OnMouseEnter(EventArgs e){hover=true;Invalidate();base.OnMouseEnter(e);}
        protected override void OnMouseLeave(EventArgs e){hover=pressed=false;Invalidate();base.OnMouseLeave(e);}
        protected override void OnMouseDown(MouseEventArgs e){pressed=true;Invalidate();base.OnMouseDown(e);}
        protected override void OnMouseUp(MouseEventArgs e){pressed=false;Invalidate();base.OnMouseUp(e);}
        protected override void OnGotFocus(EventArgs e){Invalidate();base.OnGotFocus(e);}
        protected override void OnLostFocus(EventArgs e){Invalidate();base.OnLostFocus(e);}
        protected override void OnPaint(PaintEventArgs e) {
            var g=e.Graphics;g.Clear(BackColor);g.SmoothingMode=SmoothingMode.AntiAlias;g.ScaleTransform(UiScale,UiScale);
            float w=Width/UiScale,h=Height/UiScale;
            Color fill=Primary?Color.FromArgb(131,144,249):Color.FromArgb(29,35,48);
            if(Tile)fill=Color.FromArgb(22,27,38);if(Quiet)fill=hover?Color.FromArgb(27,32,44):BackColor;
            if(hover&&!Quiet)fill=Primary?Color.FromArgb(150,161,255):Color.FromArgb(35,42,59);
            if(pressed)fill=Primary?Color.FromArgb(114,129,231):Color.FromArgb(40,47,63);
            if(!Enabled)fill=Color.FromArgb(25,29,39);
            using(var shape=PrismBrand.Rounded(new RectangleF(.5F,.5F,w-1,h-1),Tile?13:10))
            using(var brush=new SolidBrush(fill))
            using(var pen=new Pen(Tile?Color.FromArgb(41,49,66):Quiet?fill:Color.FromArgb(51,60,79))) {g.FillPath(brush,shape);g.DrawPath(pen,shape);}
            Color ink=!Enabled?Color.FromArgb(102,112,132):Primary?Color.FromArgb(18,24,46):ForeColor;
            if(Tile) {
                PrismWindow.DrawGlyph(g,Glyph,new RectangleF(16,16,22,22),Color.FromArgb(158,174,246));
                PrismWindow.TextAt(g,Text,14,FontStyle.Bold,new RectangleF(48,13,w-64,23),ink);
                PrismWindow.TextAt(g,Subtitle,11,FontStyle.Regular,new RectangleF(48,38,w-60,22),Color.FromArgb(147,159,182));
            } else {
                float textWidth;using(var font=PrismWindow.UiFont(12.5F,FontStyle.Regular))textWidth=g.MeasureString(Text,font).Width;
                float group=textWidth+(Glyph.Length>0?24:0),x=Math.Max(10,(w-group)/2);
                if(Glyph.Length>0)PrismWindow.DrawGlyph(g,Glyph,new RectangleF(x,(h-16)/2,16,16),ink);
                PrismWindow.TextAt(g,Text,12.5F,FontStyle.Regular,new RectangleF(x+(Glyph.Length>0?24:0),(h-22)/2,w-x-10,23),ink);
            }
            if(Focused&&ShowFocusCues)using(var pen=new Pen(Color.FromArgb(177,190,255),1.3F))using(var shape=PrismBrand.Rounded(new RectangleF(3,3,w-6,h-6),8))g.DrawPath(pen,shape);
        }
    }

    public sealed class PrismWindow : Form {
        public const string Version="0.9.0-alpha.19";
        private static readonly Color Canvas=Color.FromArgb(15,18,26), Surface=Color.FromArgb(22,27,38),
            Border=Color.FromArgb(40,48,64), Ink=Color.FromArgb(234,239,249), Muted=Color.FromArgb(147,159,182),
            Accent=Color.FromArgb(155,171,255), Green=Color.FromArgb(112,218,180), Amber=Color.FromArgb(234,188,119);
        private readonly PrismAction connectButton,pauseButton,scanButton,directoryButton,pricesButton,guideButton,quotaButton,logButton,exitButton,updateButton;
        private QuotaConfig quotaConfig=new QuotaConfig();
        private bool quotaVaultOk=true;
        private QuotaWindow quotaWindow;
        private MaintenanceWindow maintenanceWindow;
        private readonly PrismAction maintenanceButton;
        private Dictionary<string,object> quotaSnapshot;
        private ToolStripMenuItem updateMenuItem;
        private readonly PrismAction minimizeButton,maximizeButton,closeButton;
        private readonly NotifyIcon tray;
        private readonly ToolTip tips=new ToolTip();
        private readonly List<string> activity=new List<string>();
        private readonly Dictionary<string,string> lastMessages=new Dictionary<string,string>();
        private readonly string root=AppDomain.CurrentDomain.BaseDirectory;
        private readonly string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Prism for Codex","Standalone");
        private readonly bool preview;
        private Process backend;
        private bool closing,showLog,partial,usageError;
        private float scale=1;
        private string connectionState="starting",connectionDetail="正在准备本地连接…",notice="",scanNote="等待第一次采集";
        private long? total,input,output;
        private DateTime? scannedAt;
        private int logOffset;
        private RectangleF toolsArea;
        private DateTime noticeUntil;
        private string updateState="idle",updateVersion="",updateDetail="启动后检查新版，24小时内复用成功结果；下载和重启需要你的确认。",updateAck="";
        private DateTime updateRetryAt=DateTime.MinValue;
        private bool updateHandoff;
        private string updateNotified="";
        private readonly System.Windows.Forms.Timer noticeTimer=new System.Windows.Forms.Timer();
        [DllImport("dwmapi.dll")]private static extern int DwmSetWindowAttribute(IntPtr hwnd,int attr,ref int value,int size);
        [DllImport("user32.dll")]private static extern bool ReleaseCapture();
        [DllImport("user32.dll")]private static extern IntPtr SendMessage(IntPtr hwnd,int message,IntPtr wparam,IntPtr lparam);

        public PrismWindow(bool previewMode=false) {
            preview=previewMode;Text="Prism for Codex";FormBorderStyle=FormBorderStyle.None;ClientSize=new Size(860,620);StartPosition=FormStartPosition.CenterScreen;
            AutoScaleMode=AutoScaleMode.None;BackColor=Canvas;ForeColor=Ink;DoubleBuffered=true;
            SetStyle(ControlStyles.ResizeRedraw,true);Font=UiFont(12,FontStyle.Regular);AccessibleName="Prism for Codex 独立控制中心";
            try {Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);}catch{}
            connectButton=Action("连接 Codex","link",delegate{Send("connect");},true);
            pauseButton=Action("暂停增强","pause",delegate{Send(connectionState=="paused"?"connect":"pause");});
            scanButton=Action("刷新","refresh",delegate{Send("scan");},false,true);
            connectButton.BackColor=pauseButton.BackColor=scanButton.BackColor=Surface;
            directoryButton=Tile("数据目录","folder","本地数据与参考价格",delegate{Directory.CreateDirectory(data);Process.Start("explorer.exe","\""+data+"\"");});
            pricesButton=Tile("同步参考价","refresh","检查官方模型与价格更新",delegate{Send("sync-prices");});
            guideButton=Tile("使用说明","book","安装、功能与常见问题",delegate{OpenGuide();});
            quotaButton=Tile("API 额度","chart","多个 API · 余额与用量",delegate{OpenQuotas();});
            maintenanceButton=Action("维护中心","folder",delegate{OpenMaintenance();},false,true);
            logButton=Action("活动记录","chevron",delegate{showLog=!showLog;UpdateControls();},false,true);
            exitButton=Action("退出 Prism","exit",delegate{Exit();},false,true);
            updateButton=Action("检查更新","refresh",delegate{CheckOrInstallUpdate();},false,true);
            minimizeButton=Action("","minimize",delegate{WindowState=FormWindowState.Minimized;},false,true);minimizeButton.AccessibleName="最小化";
            maximizeButton=Action("","maximize",delegate{ToggleMaximize();},false,true);maximizeButton.AccessibleName="最大化";
            closeButton=Action("","close",delegate{Close();},false,true);closeButton.AccessibleName="关闭到托盘";
            tips.SetToolTip(closeButton,"关闭到系统托盘，Prism 继续运行。");
            tips.SetToolTip(pauseButton,"暂停会移除 Codex 内的增强界面；恢复时重新连接。");
            var menu=new ContextMenuStrip{BackColor=Surface,ForeColor=Ink,ShowImageMargin=false};
            menu.Items.Add("打开 Prism",null,delegate{Restore();});menu.Items.Add("刷新用量",null,delegate{Send("scan");});
            menu.Items.Add("同步官方参考价",null,delegate{Send("sync-prices");});
            menu.Items.Add("API 额度与账户…",null,delegate{OpenQuotas();});
            menu.Items.Add("导入已有本地参考价",null,delegate{Send("import-prices");});
            menu.Items.Add("恢复历史用量…",null,delegate{RecoverUsage();});
            menu.Items.Add("维护中心 · 诊断与备份…",null,delegate{OpenMaintenance();});
            updateMenuItem=new ToolStripMenuItem("检查更新");updateMenuItem.Click+=delegate{Restore();CheckOrInstallUpdate();};menu.Items.Add(updateMenuItem);
            menu.Items.Add(new ToolStripSeparator());menu.Items.Add("退出 Prism",null,delegate{Exit();});
            tray=new NotifyIcon{Text="Prism for Codex",Icon=Icon??SystemIcons.Application,Visible=!preview,ContextMenuStrip=menu};
            tray.DoubleClick+=delegate{Restore();};
            tray.BalloonTipClicked+=delegate{Restore();};
            FormClosing+=delegate(object sender,FormClosingEventArgs e){if(!closing&&!preview){e.Cancel=true;Hide();}};
            Shown+=delegate{if(!preview)StartBackend();};
            noticeTimer.Interval=1000;noticeTimer.Tick+=delegate{
                if(notice.Length>0&&DateTime.Now>noticeUntil){notice="";Invalidate();}
                if(updateRetryAt!=DateTime.MinValue&&DateTime.UtcNow>=updateRetryAt){updateRetryAt=DateTime.MinValue;UpdateControls();}
                if(notice.Length==0&&(updateRetryAt==DateTime.MinValue||updateVersion.Length>0))noticeTimer.Stop();
            };
            UpdateControls();
            string[] args=Environment.GetCommandLineArgs();int ackIndex=Array.IndexOf(args,"--update-ack");
            if(ackIndex>=0&&ackIndex+1<args.Length)updateAck=args[ackIndex+1];
            if(Array.IndexOf(args,"--update-rolled-back")>=0)ShowNotice("更新未完成，已恢复之前的 Prism。详情见数据目录 updates 中的更新记录。");
        }
        protected override void OnLoad(EventArgs e) {
            base.OnLoad(e);scale=DeviceDpi/96F;ClientSize=new Size((int)(860*scale),(int)(620*scale));
            MinimumSize=new Size((int)(780*scale),(int)(620*scale));MaximizedBounds=Screen.FromHandle(Handle).WorkingArea;LayoutActions();DarkChrome();
        }
        protected override void OnDpiChanged(DpiChangedEventArgs e){base.OnDpiChanged(e);scale=e.DeviceDpiNew/96F;MinimumSize=new Size((int)(780*scale),(int)(620*scale));LayoutActions();Invalidate();}
        private void DarkChrome(){try{int on=1,dark=0x001A120F,rounded=2;DwmSetWindowAttribute(Handle,20,ref on,4);DwmSetWindowAttribute(Handle,35,ref dark,4);DwmSetWindowAttribute(Handle,33,ref rounded,4);}catch{}}
        private PrismAction Action(string label,string glyph,EventHandler click,bool primary=false,bool quiet=false) {
            var button=new PrismAction{Text=label,Glyph=glyph,Primary=primary,Quiet=quiet,AccessibleName=label,TabStop=true};
            button.Click+=click;Controls.Add(button);return button;
        }
        private PrismAction Tile(string label,string glyph,string subtitle,EventHandler click){var button=Action(label,glyph,click);button.Tile=true;button.Subtitle=subtitle;return button;}
        private void Position(PrismAction button,float x,float y,float w,float h){button.UiScale=scale;button.Bounds=new Rectangle((int)(x*scale),(int)(y*scale),(int)(w*scale),(int)(h*scale));}
        protected override void OnResize(EventArgs e){base.OnResize(e);if(connectButton!=null)LayoutActions();Invalidate();}
        private void LayoutActions() {
            float w=ClientSize.Width/scale,h=ClientSize.Height/scale,m=28,inner=w-m*2;
            Position(connectButton,w-190,142,134,40);Position(pauseButton,w-332,142,128,40);
            float split=(inner-16)*.59F;Position(scanButton,m+split-78,258,62,28);
            float tile=(inner-36)/4;Position(quotaButton,m,446,tile,78);Position(directoryButton,m+tile+12,446,tile,78);Position(pricesButton,m+2*(tile+12),446,tile,78);Position(guideButton,m+3*(tile+12),446,tile,78);
            Position(logButton,w-154,408,126,30);Position(exitButton,w-146,h-48,118,30);
            Position(maintenanceButton,w-282,408,120,30);
            Position(updateButton,w-356,h-48,196,30);
            Position(minimizeButton,w-128,8,36,28);Position(maximizeButton,w-88,8,36,28);Position(closeButton,w-48,8,36,28);
            toolsArea=new RectangleF(m,446,inner,Math.Max(78,h-530));
            directoryButton.Visible=pricesButton.Visible=guideButton.Visible=quotaButton.Visible=!showLog;
        }
        private void UpdateControls() {
            bool connected=connectionState=="connected",busy=connectionState=="starting"||connectionState=="connecting";
            connectButton.Text=busy?"正在连接…":connected?"重新连接":"连接 Codex";connectButton.AccessibleName=connectButton.Text;connectButton.Enabled=!busy;
            pauseButton.Text=connectionState=="paused"?"恢复增强":"暂停增强";pauseButton.Glyph=connectionState=="paused"?"play":"pause";pauseButton.AccessibleName=pauseButton.Text;
            pauseButton.Enabled=connected||connectionState=="paused";
            scanButton.Enabled=true;
            logButton.Text=showLog?"收起记录":"活动记录";logButton.Glyph=showLog?"up":"chevron";logButton.AccessibleName=logButton.Text;
            AccessibleDescription=TitleForState()+"。今日 Token "+(total.HasValue?total.Value.ToString("N0"):"尚未采集");
            tips.SetToolTip(connectButton,connectionDetail);LayoutActions();Invalidate();
            bool updateCooling=updateVersion.Length==0&&updateRetryAt>DateTime.UtcNow;
            bool updateBusy=updateState=="update-checking"||updateState=="update-downloading"||updateHandoff||updateCooling;
            updateButton.Text=updateHandoff?"正在重启…":updateState=="update-downloading"?"下载校验中…":updateState=="update-checking"?"检查中…":updateVersion.Length>0?"更新至 "+updateVersion:updateCooling?"可重试 "+updateRetryAt.ToLocalTime().ToString("HH:mm"):"检查更新";
            updateButton.AccessibleName=updateButton.Text;updateButton.Enabled=!updateBusy;
            updateButton.Primary=updateVersion.Length>0;tips.SetToolTip(updateButton,updateDetail);
            if(updateMenuItem!=null){updateMenuItem.Text=updateButton.Text;updateMenuItem.Enabled=updateButton.Enabled;}
            if(updateState=="update-downloading"||updateHandoff){connectButton.Enabled=pauseButton.Enabled=scanButton.Enabled=false;}
        }
        private string TitleForState(){switch(connectionState){case"connected":return"已连接 Codex";case"paused":return"视觉增强已暂停";case"error":case"stopped":return"后台连接已停止";case"waiting":return"等待连接 Codex";default:return"正在连接 Codex";}}
        private string DetailForState(){switch(connectionState){case"connected":return"主题、壁纸和会话工具已就绪";case"paused":return"Codex 继续运行，可随时恢复增强";case"waiting":return"请检查 Codex 状态，再重新连接";case"error":case"stopped":return"请重新打开 Prism 后再试";default:return"正在准备你的工作台，请稍候";}}
        protected override void OnPaint(PaintEventArgs e) {
            base.OnPaint(e);var g=e.Graphics;g.ScaleTransform(scale,scale);g.SmoothingMode=SmoothingMode.AntiAlias;
            float w=ClientSize.Width/scale,h=ClientSize.Height/scale,m=28,inner=w-56;
            PrismBrand.Draw(g,new RectangleF(m,24,48,48));TextAt(g,"Prism",29,FontStyle.Bold,new RectangleF(90,20,180,42),Ink);
            TextAt(g,"让 Codex，更合你的习惯",12,FontStyle.Regular,new RectangleF(92,59,300,24),Muted);
            Pill(g,new RectangleF(w-188,48,160,29),"独立版  ·  "+Version,Accent,Color.FromArgb(25,30,46));
            Card(g,new RectangleF(m,104,inner,122),16);
            Color statusColor=connectionState=="connected"?Green:connectionState=="paused"?Muted:Amber;
            using(var glow=new SolidBrush(Color.FromArgb(25,statusColor)))g.FillEllipse(glow,m+24,137,30,30);
            using(var dot=new SolidBrush(statusColor))g.FillEllipse(dot,m+34,147,10,10);
            TextAt(g,"连接状态",10.5F,FontStyle.Regular,new RectangleF(m+72,122,230,18),Muted);
            TextAt(g,TitleForState(),23,FontStyle.Bold,new RectangleF(m+72,145,Math.Max(210,inner-420),35),Ink);
            TextAt(g,DetailForState(),11,FontStyle.Regular,new RectangleF(m+72,184,Math.Max(210,inner-400),21),Muted);
            float left=(inner-16)*.59F,right=inner-left-16;
            Card(g,new RectangleF(m,244,left,150),15);Card(g,new RectangleF(m+left+16,244,right,150),15);
            TextAt(g,"今日 Token",12,FontStyle.Regular,new RectangleF(m+22,264,180,24),Muted);
            string value=total.HasValue?total.Value.ToString("N0",CultureInfo.InvariantCulture):"—";
            float size=36;using(var font=UiFont(size,FontStyle.Bold))if(g.MeasureString(value,font).Width>left-44)size=29;
            TextAt(g,value,size,FontStyle.Bold,new RectangleF(m+20,297,left-38,53),Ink);
            TextAt(g,input.HasValue?"输入 "+Compact(input.Value)+"   ·   输出 "+Compact(output??0):"本机用量将自动更新",11,FontStyle.Regular,new RectangleF(m+22,359,left-40,22),Muted);
            float rx=m+left+38;TextAt(g,"采集状态",12,FontStyle.Regular,new RectangleF(rx,264,right-44,22),Muted);
            TextAt(g,usageError?"等待重试":"自动采集",22,FontStyle.Bold,new RectangleF(rx,298,right-44,35),usageError?Amber:Ink);
            TextAt(g,partial?"部分历史记录不完整":usageError?"点击刷新可重新采集":"每 30 秒更新 · 数据留在本机",11,FontStyle.Regular,new RectangleF(rx,339,right-44,21),partial||usageError?Amber:Muted);
            TextAt(g,scannedAt.HasValue?"最近更新 "+scannedAt.Value.ToLocalTime().ToString("HH:mm:ss"):"等待首次更新",10.5F,FontStyle.Regular,new RectangleF(rx,363,right-44,20),Muted);
            TextAt(g,showLog?"最近活动":"快捷操作",13,FontStyle.Bold,new RectangleF(m,414,300,25),Ink);if(showLog)DrawLog(g,toolsArea);
            TextAt(g,notice.Length>0?notice:"所有功能均在 Prism 内管理，无需打开其他辅助程序。",11,FontStyle.Regular,new RectangleF(m,Math.Max(542,h-76),inner-4,24),notice.Length>0?Accent:Muted);
            using(var pen=new Pen(Border))g.DrawLine(pen,m,h-58,w-m,h-58);
            using(var dot=new SolidBrush(Color.FromArgb(95,115,148)))g.FillEllipse(dot,m,h-32,5,5);
            TextAt(g,"关闭窗口后驻留托盘",10.5F,FontStyle.Regular,new RectangleF(m+13,h-39,inner-350,24),Muted);
            using(var outline=new Pen(Border))using(var shape=PrismBrand.Rounded(new RectangleF(.5F,.5F,w-1,h-1),17))g.DrawPath(outline,shape);
        }
        private void DrawLog(Graphics g,RectangleF bounds) {
            Card(g,bounds,12);int rows=Math.Max(2,(int)((bounds.Height-22)/24)),end=Math.Max(0,activity.Count-logOffset),start=Math.Max(0,end-rows);
            if(activity.Count==0){TextAt(g,"连接与采集动态会显示在这里",11,FontStyle.Regular,new RectangleF(bounds.X+18,bounds.Y+18,bounds.Width-36,25),Muted);return;}
            for(int i=start;i<end;i++)TextAt(g,activity[i],11,FontStyle.Regular,new RectangleF(bounds.X+16,bounds.Y+12+(i-start)*24,bounds.Width-32,23),i==end-1?Ink:Muted);
        }
        protected override void OnMouseWheel(MouseEventArgs e){base.OnMouseWheel(e);if(showLog&&toolsArea.Contains(e.X/scale,e.Y/scale)){logOffset=Math.Max(0,Math.Min(Math.Max(0,activity.Count-3),logOffset-Math.Sign(e.Delta)));Invalidate();}}
        protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left&&e.Y<96*scale){ReleaseCapture();SendMessage(Handle,0xA1,new IntPtr(2),IntPtr.Zero);}}
        protected override void OnMouseDoubleClick(MouseEventArgs e){base.OnMouseDoubleClick(e);if(e.Button==MouseButtons.Left&&e.Y<96*scale)ToggleMaximize();}
        private void ToggleMaximize(){WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;}
        protected override void WndProc(ref Message message){base.WndProc(ref message);if(message.Msg==0x84&&WindowState==FormWindowState.Normal){long value=message.LParam.ToInt64();var point=PointToClient(new Point((short)(value&0xffff),(short)((value>>16)&0xffff)));int edge=(int)(7*scale);bool l=point.X<edge,r=point.X>=ClientSize.Width-edge,t=point.Y<edge,b=point.Y>=ClientSize.Height-edge;if(l||r||t||b)message.Result=new IntPtr(t?(l?13:r?14:12):b?(l?16:r?17:15):l?10:11);}}
        private static void Card(Graphics g,RectangleF bounds,float radius){using(var shape=PrismBrand.Rounded(bounds,radius))using(var fill=new SolidBrush(Surface))using(var pen=new Pen(Border)){g.FillPath(fill,shape);g.DrawPath(pen,shape);}}
        private static void Pill(Graphics g,RectangleF bounds,string text,Color color,Color background){using(var shape=PrismBrand.Rounded(bounds,8))using(var fill=new SolidBrush(background))g.FillPath(fill,shape);TextAt(g,text,10.5F,FontStyle.Regular,new RectangleF(bounds.X+12,bounds.Y+7,bounds.Width-16,bounds.Height-3),color);}
        public static Font UiFont(float size,FontStyle style){return new Font("Microsoft YaHei UI",size,style,GraphicsUnit.Pixel);}
        public static void TextAt(Graphics g,string value,float size,FontStyle style,RectangleF box,Color color){using(var font=UiFont(size,style))using(var brush=new SolidBrush(color))using(var format=new StringFormat{Trimming=StringTrimming.EllipsisCharacter,FormatFlags=StringFormatFlags.NoWrap})g.DrawString(value,font,brush,box,format);}
        public static void DrawGlyph(Graphics g,string name,RectangleF bounds,Color color) {
            var state=g.Save();g.TranslateTransform(bounds.X,bounds.Y);g.ScaleTransform(bounds.Width/20,bounds.Height/20);
            using(var pen=new Pen(color,1.55F){StartCap=LineCap.Round,EndCap=LineCap.Round,LineJoin=LineJoin.Round}) {
                switch(name){case"link":g.DrawArc(pen,2,7,10,7,70,260);g.DrawArc(pen,8,4,10,7,250,260);g.DrawLine(pen,7,12,13,8);break;
                    case"pause":g.DrawLine(pen,7,4,7,16);g.DrawLine(pen,13,4,13,16);break;
                    case"play":g.DrawPolygon(pen,new[]{new PointF(6,3),new PointF(16,10),new PointF(6,17)});break;
                    case"refresh":g.DrawArc(pen,3,3,14,14,35,290);g.DrawLines(pen,new[]{new PointF(13,2),new PointF(18,3),new PointF(17,8)});break;
                    case"folder":g.DrawLines(pen,new[]{new PointF(2,6),new PointF(2,16),new PointF(18,16),new PointF(18,6),new PointF(10,6),new PointF(8,3),new PointF(2,3),new PointF(2,6)});break;
                    case"import":g.DrawLine(pen,10,2,10,12);g.DrawLines(pen,new[]{new PointF(6,8),new PointF(10,12),new PointF(14,8)});g.DrawLines(pen,new[]{new PointF(3,12),new PointF(3,17),new PointF(17,17),new PointF(17,12)});break;
                    case"book":g.DrawLines(pen,new[]{new PointF(10,17),new PointF(10,4),new PointF(3,2),new PointF(3,15),new PointF(10,17),new PointF(17,15),new PointF(17,2),new PointF(10,4)});break;
                    case"chart":g.DrawLine(pen,4,16,4,10);g.DrawLine(pen,10,16,10,4);g.DrawLine(pen,16,16,16,7);break;
                    case"check":g.DrawLines(pen,new[]{new PointF(4,10),new PointF(8,14),new PointF(16,6)});break;
                    case"plus":g.DrawLine(pen,10,4,10,16);g.DrawLine(pen,4,10,16,10);break;
                    case"exit":g.DrawLines(pen,new[]{new PointF(9,3),new PointF(3,3),new PointF(3,17),new PointF(9,17)});g.DrawLine(pen,8,10,18,10);g.DrawLines(pen,new[]{new PointF(14,6),new PointF(18,10),new PointF(14,14)});break;
                    case"minimize":g.DrawLine(pen,5,11,15,11);break;
                    case"maximize":g.DrawRectangle(pen,5,5,10,10);break;
                    case"close":g.DrawLine(pen,5,5,15,15);g.DrawLine(pen,15,5,5,15);break;
                    default:float a=name=="up"?12:8,b=name=="up"?7:13;g.DrawLines(pen,new[]{new PointF(5,a),new PointF(10,b),new PointF(15,a)});break;
                }
            }g.Restore(state);
        }
        private static string Compact(long value){return value>=100000000?(value/100000000D).ToString("0.##")+" 亿":value>=10000?(value/10000D).ToString("0.##")+" 万":value.ToString("N0");}
        private void Restore(){Show();WindowState=FormWindowState.Normal;Activate();}
        private void OpenGuide(){try{string chinese=Path.Combine(root,"快速开始.md");Process.Start(new ProcessStartInfo(File.Exists(chinese)?chinese:Path.Combine(root,"START-HERE.md")){UseShellExecute=true});}catch{ShowNotice("请打开便携文件夹中的快速开始文档。");}}
        private void StartBackend() {
            try {backend=new Process();backend.StartInfo=new ProcessStartInfo(Path.Combine(root,"runtime","node.exe"),"\""+Path.Combine(root,"app","host.cjs")+"\""){
                    UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,WorkingDirectory=root,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8};
                backend.StartInfo.Arguments+=" --ui-pid "+Process.GetCurrentProcess().Id;
                if(updateAck.Length>0&&updateAck.IndexOf('"')<0)backend.StartInfo.Arguments+=" --update-ack \""+updateAck+"\"";
                backend.OutputDataReceived+=delegate(object sender,DataReceivedEventArgs e){if(e.Data!=null)Receive(e.Data);};backend.ErrorDataReceived+=delegate{};
                backend.EnableRaisingEvents=true;backend.Exited+=delegate{Receive("{\"kind\":\"stopped\",\"message\":\"Prism 后台已停止。\"}");};
                backend.Start();backend.BeginOutputReadLine();backend.BeginErrorReadLine();
                try{quotaConfig=QuotaVault.Load(Path.Combine(data,"api-accounts-v1.dpapi"));}
                catch{quotaVaultOk=false;ShowNotice("API 密钥存储无法解密，原文件已保留。请在原 Windows 账户下恢复，或先备份该文件再重新配置。");}
            }catch{ApplyEvent(new Dictionary<string,object>{{"kind","error"},{"message","后台无法启动，请确认 app 与 runtime 文件夹完整。"}});}
        }
        private void Receive(string line){if(closing||IsDisposed||!IsHandleCreated)return;try{var value=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(line);BeginInvoke((MethodInvoker)delegate{if(!closing)ApplyEvent(value);});}catch{}}
        private static long? Count(Dictionary<string,object> value,string key){object item;if(!value.TryGetValue(key,out item)||item==null)return null;try{long n=Convert.ToInt64(item);return n>=0?(long?)n:null;}catch{return null;}}
        private void ApplyEvent(Dictionary<string,object> value) {
            if(!value.ContainsKey("kind")||!value.ContainsKey("message"))return;
            string kind=Convert.ToString(value["kind"]),message=Convert.ToString(value["message"]);
            if(kind.StartsWith("backup-",StringComparison.Ordinal)||kind=="maintenance-status"||kind=="maintenance-error"){
                if(maintenanceWindow!=null&&!maintenanceWindow.IsDisposed)maintenanceWindow.Receive(value);return;
            }
            if(kind=="quota-ready"){if(quotaVaultOk)SendQuotaConfig();return;}
            if(kind=="quotas"){object snapshot;if(value.TryGetValue("snapshot",out snapshot)){quotaSnapshot=snapshot as Dictionary<string,object>;if(quotaWindow!=null&&!quotaWindow.IsDisposed)quotaWindow.SetSnapshot(quotaSnapshot);}return;}
            if(kind=="quota-manage"){OpenQuotas();return;}
            if(kind=="quota-mark"){object marker;if(value.TryGetValue("activeId",out marker)){var copy=new JavaScriptSerializer().Deserialize<QuotaConfig>(new JavaScriptSerializer().Serialize(quotaConfig));copy.ActiveId=Convert.ToString(marker);SaveQuotaConfig(copy);}return;}
            if(kind.StartsWith("update-",StringComparison.Ordinal)) {
                updateState=kind;updateDetail=message;
                DateTime retry;if(value.ContainsKey("updateRetryAt"))updateRetryAt=DateTime.TryParse(Convert.ToString(value["updateRetryAt"]),null,DateTimeStyles.RoundtripKind,out retry)?retry.ToUniversalTime():DateTime.MinValue;
                if(updateRetryAt>DateTime.UtcNow&&updateVersion.Length==0)noticeTimer.Start();
                if(value.ContainsKey("updateVersion"))updateVersion=Convert.ToString(value["updateVersion"]);
                if(kind=="update-available"&&!preview&&updateVersion.Length>0&&updateNotified!=updateVersion){
                    updateNotified=updateVersion;tray.ShowBalloonTip(7000,"Prism 有新版本","发现 "+updateVersion+"。点击打开窗口，再选择更新并重启。",ToolTipIcon.Info);
                }
                if(kind=="update-current")updateVersion="";
                if(kind=="update-available"||kind=="update-error"||kind=="update-current"||kind=="update-cooldown"||kind=="update-checking"||kind=="update-downloading")ShowNotice(message);
                if(kind=="update-restarting"){updateHandoff=true;UpdateControls();if(!preview)BeginInvoke((MethodInvoker)delegate{Exit();});}
            }
            else if(kind=="usage") {total=Count(value,"todayTokens");input=Count(value,"inputTokens");output=Count(value,"outputTokens");
                partial=value.ContainsKey("incomplete")&&Convert.ToBoolean(value["incomplete"]);usageError=false;
                DateTime time;scannedAt=value.ContainsKey("scannedAt")&&DateTime.TryParse(Convert.ToString(value["scannedAt"]),null,DateTimeStyles.RoundtripKind,out time)?time:DateTime.Now;
                scanNote=partial?"部分旧日志缺少完整基线；仍展示已收集的用量。":"已扫描本机的用量事件。";
            }else if(kind=="prices"||kind=="usage-recovery")ShowNotice(message);
            else if(kind=="usage-warning"||kind=="warning"){usageError=true;scanNote=message;ShowNotice(message);}
            else if(kind=="connected"||kind=="connecting"||kind=="starting"||kind=="waiting"||kind=="paused"||kind=="error"||kind=="stopped"){
                connectionState=kind;connectionDetail=message;if(kind=="waiting"||kind=="error")ShowNotice(message);}
            string prior;if(!lastMessages.TryGetValue(kind,out prior)||prior!=message){lastMessages[kind]=message;activity.Add(DateTime.Now.ToString("HH:mm:ss")+"   "+message);if(activity.Count>80)activity.RemoveAt(0);logOffset=0;}
            tips.SetToolTip(scanButton,scanNote);UpdateControls();
        }
        private void ShowNotice(string message){notice=message;noticeUntil=DateTime.Now.AddSeconds(12);noticeTimer.Start();Invalidate();}
        private void OpenMaintenance(){if(maintenanceWindow==null||maintenanceWindow.IsDisposed)maintenanceWindow=new MaintenanceWindow(v=>{if(!preview)SendObject(v);},()=>backend,root);
            maintenanceWindow.Show();if(maintenanceWindow.WindowState==FormWindowState.Minimized)maintenanceWindow.WindowState=FormWindowState.Normal;maintenanceWindow.Activate();}
        private void OpenQuotas(){
            if(!quotaVaultOk){MessageBox.Show(this,"本机 API 密钥文件无法解密。为避免覆盖，账户编辑已暂停。请在原 Windows 用户下打开，或备份数据目录中的 api-accounts-v1.dpapi 后重新配置。","API 额度",MessageBoxButtons.OK,MessageBoxIcon.Information);return;}
            if(quotaWindow==null||quotaWindow.IsDisposed)quotaWindow=new QuotaWindow(()=>quotaConfig,SaveQuotaConfig,id=>SendObject(new Dictionary<string,object>{{"action","quota-refresh"},{"id",id}}));
            quotaWindow.SetSnapshot(quotaSnapshot);quotaWindow.Show();if(quotaWindow.WindowState==FormWindowState.Minimized)quotaWindow.WindowState=FormWindowState.Normal;quotaWindow.Activate();
        }
        private bool SaveQuotaConfig(QuotaConfig value){
            if(preview)return false;
            try{if(!quotaVaultOk)throw new IOException();QuotaVault.Save(Path.Combine(data,"api-accounts-v1.dpapi"),value);quotaConfig=value;SendQuotaConfig();return true;}
            catch{MessageBox.Show(this,"API 配置未保存，请检查数据目录权限。已有密钥文件保留。","API 额度",MessageBoxButtons.OK,MessageBoxIcon.Information);return false;}
        }
        private void SendQuotaConfig(){SendObject(new Dictionary<string,object>{{"action","quota-config"},{"config",new Dictionary<string,object>{{"activeId",quotaConfig.ActiveId},{"profiles",quotaConfig.Profiles.ConvertAll(p=>(object)new Dictionary<string,object>{{"id",p.Id},{"name",p.Name},{"baseUrl",p.BaseUrl},{"key",p.Key}})}}}});}
        private void SendObject(object value){try{if(backend!=null&&!backend.HasExited)BackendInput.WriteLine(backend,new JavaScriptSerializer().Serialize(value));}catch{ShowNotice("后台未连接，请重新打开 Prism。");}}
        private void CheckOrInstallUpdate(){
            if(preview){ShowNotice("界面预览：更新不会联网、安装或重启程序。");return;}
            if(!updateButton.Enabled)return;
            if(updateVersion.Length==0){Send("check-update");return;}
            if(MessageBox.Show(this,"将下载并校验 Prism "+updateVersion+"，随后自动退出并重启 Prism 和 Codex。\n\n请先保存未发送内容并完成正在执行的任务。更新会保留原程序路径、设置、壁纸及本地统计，并备份旧版文件。\n\n是否继续更新并重启？","Prism 更新",MessageBoxButtons.YesNo,MessageBoxIcon.Information,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
            Send("install-update");
        }
        private void RecoverUsage(){
            if(preview){ShowNotice("界面预览：此处不会恢复真实用量。");return;}
            using(var picker=new OpenFileDialog{Title="选择旧版数字用量缓存（恢复前自动备份）",Filter="JSON 数字缓存 (*.json)|*.json",CheckFileExists=true,Multiselect=false}){
                if(picker.ShowDialog(this)!=DialogResult.OK)return;
                try{if(backend!=null&&!backend.HasExited){
                    var value=new Dictionary<string,object>{{"action","recover-usage"},{"file",picker.FileName}};
                    BackendInput.WriteLine(backend,new JavaScriptSerializer().Serialize(value));
                    ShowNotice("正在核对旧数字明细，恢复前会先备份历史账本。");
                }else ShowNotice("后台未连接，请重新打开 Prism。");}catch{ShowNotice("历史恢复请求未发送，请重新打开 Prism 后再试。");}
            }
        }
        private void Send(string action){if(preview){ShowNotice("界面预览：此处不会连接真实 Codex。");return;}try{if(backend!=null&&!backend.HasExited)BackendInput.WriteLine(backend,"{\"action\":\""+action+"\"}");}catch{ShowNotice("后台未连接，请重新打开 Prism。");}}
        private void Exit(){if(closing)return;closing=true;Send("exit");noticeTimer.Stop();try{if(backend!=null&&!backend.HasExited&&!backend.WaitForExit(5000))backend.Kill();}catch{}tray.Visible=false;tray.Dispose();Application.Exit();}
        protected override void Dispose(bool disposing){if(disposing){noticeTimer.Dispose();tips.Dispose();tray.Dispose();}base.Dispose(disposing);}

        public void SetPreview(string state) {
            ApplyEvent(new Dictionary<string,object>{{"kind","usage"},{"message","示例用量已更新"},{"todayTokens",1248087L},{"inputTokens",1180000L},{"outputTokens",68087L},{"incomplete",true},{"scannedAt",DateTime.Now.ToString("o")}});
            ApplyEvent(new Dictionary<string,object>{{"kind",state},{"message",state=="connected"?"Prism 已连接 Codex。":state=="paused"?"视觉增强已停止。":"等待 Codex 连接。"}});notice="";
        }
        public void VerifyUi() {
            SetPreview("connected");int count=activity.Count;ApplyEvent(new Dictionary<string,object>{{"kind","prices"},{"message","已有本地参考价已导入。"}});
            if(connectionState!="connected")throw new Exception("A price event changed connection state.");
            ApplyEvent(new Dictionary<string,object>{{"kind","prices"},{"message","已有本地参考价已导入。"}});
            if(activity.Count!=count+1)throw new Exception("Repeated events were not deduplicated.");
            if(connectButton.Text!="重新连接"||!pauseButton.Enabled)throw new Exception("Connected controls are inconsistent.");
            SetPreview("paused");if(pauseButton.Text!="恢复增强")throw new Exception("Paused controls are inconsistent.");
            showLog=true;UpdateControls();if(directoryButton.Visible)throw new Exception("Log panel did not replace shortcut tiles.");
            showLog=false;SetPreview("connected");
            ApplyEvent(new Dictionary<string,object>{{"kind","update-available"},{"message","示例新版可用"},{"updateVersion","0.9.0-alpha.99"}});
            if(connectionState!="connected"||!updateButton.Enabled||updateButton.Text.IndexOf("alpha.99")<0)throw new Exception("Update notification changed connection state or has no action.");
            ApplyEvent(new Dictionary<string,object>{{"kind","update-downloading"},{"message","示例下载进度"}});
            if(updateButton.Enabled||connectionState!="connected")throw new Exception("Update download state is inconsistent.");
            if(connectButton.Enabled||pauseButton.Enabled)throw new Exception("Update must not race native connect/pause commands.");
            ApplyEvent(new Dictionary<string,object>{{"kind","update-error"},{"message","示例更新失败，旧版保留"}});
            if(!updateButton.Enabled||connectionState!="connected")throw new Exception("Update retry state is inconsistent.");
            ApplyEvent(new Dictionary<string,object>{{"kind","update-cooldown"},{"message","示例限流：等待指定时间"},{"updateVersion",""},{"updateRetryAt",DateTime.UtcNow.AddMinutes(5).ToString("o")}});
            if(updateButton.Enabled||!updateButton.Text.StartsWith("可重试 ")||connectionState!="connected")throw new Exception("Update cooldown state is inconsistent.");
            updateRetryAt=DateTime.UtcNow.AddSeconds(-1);UpdateControls();if(!updateButton.Enabled)throw new Exception("Expired update cooldown did not unlock.");
            ApplyEvent(new Dictionary<string,object>{{"kind","update-current"},{"message","示例：已是最新版"}});
        }
        [STAThread]public static void Main(string[] args) {
            bool previewMode=Array.IndexOf(args,"--render-preview")>=0;
            if(Array.IndexOf(args,"--test-quota-vault")>=0){QuotaVault.Verify(args[Array.IndexOf(args,"--test-quota-vault")+1]);return;}
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            if(Array.IndexOf(args,"--render-quota-preview")>=0){QuotaWindow.RenderPreview(args[Array.IndexOf(args,"--render-quota-preview")+1]);return;}
            if(Array.IndexOf(args,"--render-maintenance-preview")>=0){MaintenanceWindow.RenderPreview(args[Array.IndexOf(args,"--render-maintenance-preview")+1]);return;}
            if(Array.IndexOf(args,"--test-maintenance-sampling")>=0){MaintenanceWindow.VerifySampling(args[Array.IndexOf(args,"--test-maintenance-sampling")+1]);return;}
            if(previewMode){int i=Array.IndexOf(args,"--render-preview");string folder=args[i+1];Directory.CreateDirectory(folder);
                using(var window=new PrismWindow(true)){window.Show();Application.DoEvents();window.VerifyUi();
                    foreach(float factor in new[]{1F,1.25F,1.5F,2F}){window.scale=factor;window.ClientSize=new Size((int)(860*factor),(int)(620*factor));window.LayoutActions();window.SetPreview("connected");Application.DoEvents();using(var image=new Bitmap(window.Width,window.Height)){window.DrawToBitmap(image,new Rectangle(Point.Empty,window.Size));image.Save(Path.Combine(folder,"prism-ui-"+(int)(factor*100)+".png"),ImageFormat.Png);}}
                    window.scale=1;window.ClientSize=new Size(860,620);window.showLog=true;window.UpdateControls();Application.DoEvents();using(var image=new Bitmap(window.Width,window.Height)){window.DrawToBitmap(image,new Rectangle(Point.Empty,window.Size));image.Save(Path.Combine(folder,"prism-ui-activity.png"),ImageFormat.Png);}window.closing=true;window.Close();}
                File.WriteAllText(Path.Combine(folder,"ui-checks.txt"),"PASS price/status separation, duplicate-event suppression, connected/paused controls, log visibility, 100/125/150/200 percent layout snapshots.");return;}
            bool created;using(var mutex=new Mutex(true,"Local\\PrismForCodexStandalone",out created)){
                if(!created){MessageBox.Show("Prism 已在运行，请从系统托盘打开。","Prism for Codex");return;}Application.Run(new PrismWindow());}
        }
    }
}
