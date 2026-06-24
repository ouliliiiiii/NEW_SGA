import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JoursFeries } from './jours-feries';

describe('JoursFeries', () => {
  let component: JoursFeries;
  let fixture: ComponentFixture<JoursFeries>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JoursFeries],
    }).compileComponents();

    fixture = TestBed.createComponent(JoursFeries);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
