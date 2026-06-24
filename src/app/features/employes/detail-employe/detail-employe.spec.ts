import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailEmploye } from './detail-employe';

describe('DetailEmploye', () => {
  let component: DetailEmploye;
  let fixture: ComponentFixture<DetailEmploye>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailEmploye],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailEmploye);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
