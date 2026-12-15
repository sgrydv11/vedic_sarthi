import {CommonModule} from '@angular/common'
import {Component,OnInit,inject} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {HttpClient,HttpHeaders} from '@angular/common/http'

type View='home'|'book'|'track'|'staff'
@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./app.component.html',styleUrl:'./app.component.css'})
export class AppComponent implements OnInit {
  private http=inject(HttpClient)
  apiBase='http://localhost:4100/api'
  view:View='home';catalog:any={appliances:[],areas:[]};error='';notice=''
  booking:any={};photo:File|null=null;confirmation:any=null
  reference='';destination='';code='';trackingToken='';tracking:any=null;otpSent=false;newStart='';newEnd=''
  staffEmail='';staffPassword='';staffToken='';staffRole='';repairs:any[]=[];filterStatus=''
  ngOnInit(){this.http.get(this.apiBase+'/catalog').subscribe({next:data=>this.catalog=data,error:()=>this.error='Start the FixDesk API to load the repair catalog.'});const query=new URLSearchParams(location.search);if(location.pathname.startsWith('/track/')){this.reference=location.pathname.split('/').pop()||'';this.trackingToken=query.get('token')||sessionStorage.getItem('fixdesk:'+this.reference)||'';this.view='track';if(this.trackingToken)this.loadTracking()}}
  show(view:View){this.error='';this.notice='';this.view=view;if(view==='track')this.tracking=null}
  submitBooking(){this.error='';const data=new FormData();for(const [key,value] of Object.entries(this.booking))if(value!==undefined&&value!==null)data.append(key,String(value));if(this.photo)data.append('photo',this.photo);this.http.post<any>(this.apiBase+'/repairs',data).subscribe({next:result=>{this.confirmation=result;this.reference=result.reference;this.view='home'},error:e=>this.error=e.error?.error||'Could not create the repair request.'})}
  onPhoto(event:Event){this.photo=(event.target as HTMLInputElement).files?.[0]||null}
  requestCode(){this.error='';this.http.post<any>(this.apiBase+'/track/'+encodeURIComponent(this.reference)+'/request-code',{destination:this.destination}).subscribe({next:result=>{this.otpSent=true;this.notice=result.debugCode?'Demo code: '+result.debugCode:'Code sent. Check your email or phone.'},error:e=>this.error=e.error?.error||'Could not send a code.'})}
  verifyCode(){this.error='';this.http.post<any>(this.apiBase+'/track/'+encodeURIComponent(this.reference)+'/verify-code',{destination:this.destination,code:this.code}).subscribe({next:result=>{this.trackingToken=result.trackingToken;sessionStorage.setItem('fixdesk:'+this.reference,this.trackingToken);this.loadTracking()},error:e=>this.error=e.error?.error||'The code could not be verified.'})}
  loadTracking(){const headers=new HttpHeaders({'X-Tracking-Token':this.trackingToken});this.http.get<any>(this.apiBase+'/track/'+encodeURIComponent(this.reference),{headers}).subscribe({next:data=>this.tracking=data,error:e=>{this.trackingToken='';this.error=e.error?.error||'Verify your access to continue.'}})}
  decideEstimate(decision:'approved'|'declined'){const headers=new HttpHeaders({'X-Tracking-Token':this.trackingToken});this.http.post(this.apiBase+'/track/'+encodeURIComponent(this.reference)+'/estimate',{decision},{headers}).subscribe({next:()=>this.loadTracking(),error:e=>this.error=e.error?.error||'Could not record the decision.'})}
  cancelRepair(){const headers=new HttpHeaders({'X-Tracking-Token':this.trackingToken});this.http.post(this.apiBase+'/track/'+encodeURIComponent(this.reference)+'/cancel',{}, {headers}).subscribe({next:()=>this.loadTracking(),error:e=>this.error=e.error?.error||'Could not cancel this request.'})}
  rescheduleRepair(){const headers=new HttpHeaders({'X-Tracking-Token':this.trackingToken});this.http.post(this.apiBase+'/track/'+encodeURIComponent(this.reference)+'/reschedule',{preferredStart:new Date(this.newStart).toISOString(),preferredEnd:new Date(this.newEnd).toISOString()},{headers}).subscribe({next:()=>{this.notice='New visit window requested.';this.loadTracking()},error:e=>this.error=e.error?.error||'Could not request a new window.'})}
  copyLink(){navigator.clipboard?.writeText(location.origin+'/track/'+this.reference);this.notice='Tracking link copied.'}
  staffLogin(){this.error='';this.http.post<any>(this.apiBase+'/auth/login',{email:this.staffEmail,password:this.staffPassword}).subscribe({next:r=>{this.staffToken=r.token;this.staffRole=r.user.role;this.loadStaff()},error:e=>this.error=e.error?.error||'Staff sign-in failed.'})}
  loadStaff(){const headers=new HttpHeaders({Authorization:'Bearer '+this.staffToken});const options:any={headers};if(this.filterStatus)options.params={status:this.filterStatus};this.http.get<any>(this.apiBase+'/staff/repairs',options).subscribe({next:(r:any)=>this.repairs=r.repairs,error:(e:any)=>this.error=e.error?.error||'Could not load the dashboard.'})}
  updateStatus(reference:string,status:string){const headers=new HttpHeaders({Authorization:'Bearer '+this.staffToken});this.http.post(this.apiBase+'/staff/repairs/'+reference+'/status',{status,customerNote:'Status updated by FixDesk staff.'},{headers}).subscribe({next:()=>this.loadStaff(),error:e=>this.error=e.error?.error||'Could not update status.'})}
}
