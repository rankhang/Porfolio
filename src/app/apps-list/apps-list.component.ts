import { MulticolorAnimationBackgroundComponent } from 'src/app/multicolor-animation-background/multicolor-animation-background.component';
import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { SocialMediaLinkComponent } from 'src/app/social-media-link/social-media-link.component';
import { RouterLink } from '@angular/router';
import { Component, OnInit } from '@angular/core';

@Component({
  standalone: true,
  imports: [
    MulticolorAnimationBackgroundComponent,
    NavBarComponent,
    SocialMediaLinkComponent,
    RouterLink
  ],
  selector: 'app-apps-list',
  templateUrl: './apps-list.component.html',
  styleUrls: ['./apps-list.component.css']
})
export class AppsListComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
