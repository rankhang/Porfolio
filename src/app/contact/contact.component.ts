import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { SocialMediaLinkComponent } from 'src/app/social-media-link/social-media-link.component';
import { Component, OnInit } from '@angular/core';


@Component({
  standalone: true,
  imports: [
    NavBarComponent,
    SocialMediaLinkComponent
  ],
  selector: 'app-contact',
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactComponent implements OnInit {
  

  constructor() { }

  ngOnInit(): void {
  }

}
