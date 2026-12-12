import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { FormsModule } from '@angular/forms';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FirebaseApp } from 'firebase/app';
import { AbstractControl, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Auth, updateProfile, User } from 'firebase/auth';
import { collection, doc, Firestore, getFirestore, updateDoc } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, StorageReference, uploadString } from 'firebase/storage';
import { ToastService } from 'src/app/toast.service';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    FormsModule
  ],
  selector: 'app-game-setting',
  templateUrl: './game-setting.component.html',
  styleUrls: ['./game-setting.component.css']
})
export class GameSettingComponent implements OnInit {
  imagePath: any;
  
  uploadPicUrl:any = '' ; //string|null|ArrayBuffer
  
  @Input() db!: Firestore 
  @Input() auth!:Auth 
  @Input() user!:User|null
  @Input() firebaseApp!: FirebaseApp
  @Input() profilePicUrl: any;
  @Input() storageRef!:StorageReference;
  isUploadNewPic = false;
  isEditButtonClicked = false;
  isEditDoneButtonClicked = false;
  @Input() userFirstName: string = '';
  @Input() userLastName: string = '';


  isLoading = false;

 

  constructor(private toast: ToastService, fb: FormBuilder) {
    
    
  }
  

  onSelectFile(event:any) {
    
    
    
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
        this.toast.error({detail: 'Choose a JPEG, PNG, WebP or GIF up to 5 MB.'});
        return;
      }
      const reader = new FileReader();

      reader.readAsDataURL(event.target.files[0]); // read file as data url

      reader.onload = (event) => { // called once readAsDataURL is completed
        this.imagePath = event.target!.result;
        this.isUploadNewPic = true;
        
        
      }
    }
  }
  

  
 

  ngOnInit(): void {
  }


  onCloseClicked(){
    this.isUploadNewPic = false;
    this.imagePath = null;
    this.isEditButtonClicked = false;
  }

  onEditClicked(){
    this.isEditButtonClicked = true;
  }
  

  async onChangeSubmit(form: {fname?: string; lname?: string}) {
    if (!this.user || this.isLoading) return;
    this.isLoading = true;
    try {
      const changes: {fname?: string; lname?: string} = {};
      if (form.fname?.trim()) changes.fname = form.fname.trim();
      if (form.lname?.trim()) changes.lname = form.lname.trim();
      if (Object.keys(changes).length) {
        await updateDoc(doc(this.db, 'User', this.user.uid), changes);
      }
      if (this.isUploadNewPic) {
        const storage = getStorage(this.firebaseApp);
        const picture = ref(storage, this.user.email + '/profilePicture/' + this.user.uid);
        await uploadString(picture, this.imagePath, 'data_url');
        await updateProfile(this.user, {photoURL: await getDownloadURL(picture)});
      }
      this.onCloseClicked();
      this.toast.success({detail: 'Profile updated'});
    } catch (error) {
      this.toast.error({detail: 'Profile update failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }
}
