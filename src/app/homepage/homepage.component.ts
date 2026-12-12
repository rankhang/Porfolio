import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { SocialMediaLinkComponent } from 'src/app/social-media-link/social-media-link.component';
import { Component, OnInit } from '@angular/core';
import { environment } from 'src/environments/environment.prod';


@Component({
  standalone: true,
  imports: [
    NavBarComponent,
    SocialMediaLinkComponent
  ],
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.css']
})
export class HomepageComponent implements OnInit {

 


  constructor() {
    

   }

  ngOnInit(): void {
  }

  

}
