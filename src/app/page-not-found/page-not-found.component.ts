import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { SocialMediaLinkComponent } from 'src/app/social-media-link/social-media-link.component';
import { RouterLink } from '@angular/router';
import { Component, OnInit } from '@angular/core';

@Component({
  standalone: true,
  imports: [
    NavBarComponent,
    SocialMediaLinkComponent,
    RouterLink
  ],
  selector: 'app-page-not-found',
  templateUrl: './page-not-found.component.html',
  styleUrls: ['./page-not-found.component.css']
})
export class PageNotFoundComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
