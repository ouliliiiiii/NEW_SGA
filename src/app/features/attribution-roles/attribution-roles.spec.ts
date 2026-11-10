import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AttributionRoles } from './attribution-roles';

describe('AttributionRoles', () => {
  let component: AttributionRoles;
  let fixture: ComponentFixture<AttributionRoles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AttributionRoles],
    }).compileComponents();

    fixture = TestBed.createComponent(AttributionRoles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
