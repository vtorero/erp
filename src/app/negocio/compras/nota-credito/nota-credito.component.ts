import { Component, Inject, OnInit } from '@angular/core';
import { MatDialog, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ApiService } from 'app/api.service';
import { Details } from '../../../modelos/details';
import { EntregaFinalComponent } from '../../../dialog/entrega-final/entrega-final.component';
import { ModCantidadComponent } from 'app/dialog/mod-cantidad/mod-cantidad.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DetaPagos } from '../../../modelos/detapagos';
import { PagoPendienteComponent } from 'app/dialog/pago-pendiente/pago-pendiente.component';
import { lastValueFrom } from 'rxjs';
import { Notacredito } from 'app/modelos/notacredito';


@Component({
  selector: 'app-nota-credito',
  templateUrl: './nota-credito.component.html',
  styleUrls: ['./nota-credito.component.css']
})
export class NotaCreditoComponent implements OnInit {
  displayedColumns = ['codigo', 'nombre', 'cantidad','precio','subtotal'];
  displayedColumnsPago = ['id', 'nombre','caja','numero_operacion', 'monto','monto_pendiente','fecha_registro'];
  dataClientes:any;
  dataAdicional:any;
  dataDetalle:any;
  dataProveedores:any;
  dataPagos:any;
  exampleArray:any;
  sucursales:any;
  devolucion:any=0;
  facturasProveedor:any;
  activaBoton:boolean=false;
  constructor(
    public dialog: MatDialog,
    private api:ApiService,
    private _snackBar: MatSnackBar,
    @Inject(MAT_DIALOG_DATA) public dataNota:Notacredito,
    @Inject(MAT_DIALOG_DATA) public data:Notacredito,
    @Inject(MAT_DIALOG_DATA) public detalle:Details,
    @Inject(MAT_DIALOG_DATA) public detapago:DetaPagos,

  ) { }

  async ngOnInit() {
    this.dataNota.motivo='error';

    this.api.GetDetalleNota(this.data.id).subscribe(x => {
      this.dataDetalle = new MatTableDataSource();
      this.exampleArray=x;
      this.dataDetalle=this.exampleArray
      this.data.detalleVenta=this.exampleArray;
      this.dataNota.tipoDoc="07";
      });

     /* this.api.GetDetallePagoCompra(this.data.id).subscribe(d => {
        this.dataPagos = new MatTableDataSource();
        this.exampleArray=d;
        this.dataPagos=this.exampleArray
        });*/
    //this.getProveedor();
    //this.cargaSucursales();
    await this.getDataProveedor(this.data.id_proveedor);
    this.api.facturasProveedor(this.data.id_proveedor).subscribe((data)=>{
    this.facturasProveedor=data;
    })



  }

  async getDataProveedor(id: any) {
    try {
      this.dataAdicional = await lastValueFrom(this.api.getApiTablaCriterio('proveedores', id));
    } catch (error) {
      console.error('Error al obtener datos del cliente:', error);
    }
    //this.cargando=false;
  }

  seleccionaFactura(value:any){
    if(Number(this.dataNota.valor_total) > Number(value.valor_total)){
    alert(`La Nota de S/ ${this.dataNota.valor_total} es mayor que la factura S/ ${value.valor_total}`)
    this.activaBoton=false;
    }else{
      this.activaBoton=true;
    }
    console.log(value.valor_total)
    console.log()
      }

  guardarCambios(){
    this.api.enviaNotaCredito(this.data).subscribe(datos=>{
      console.log("first",this.data);
        this._snackBar.open(datos['messaje'],'OK',{duration:5000,horizontalPosition:'center',verticalPosition:'top'});
       this.cancelar();
        },
      erro=>{console.log(erro)}
        );

  }

  openMontoPendiente(enterAnimationDuration: string, exitAnimationDuration: string,id:number){
    let index=0;
    const dialogo2=this.dialog.open(PagoPendienteComponent, {width: 'auto',enterAnimationDuration,exitAnimationDuration,
    data: {clase:'modPendiente',id:id},
  });
     dialogo2.afterClosed().subscribe(ux => {

       this.api.actualizaMontoCompra(id,ux.tipoPago,ux.numero,ux.cuentaPago,ux.monto_pendiente,ux.monto).subscribe(
          data=>{
            this.api
            this._snackBar.open(data['messaje'],'OK',{duration:5000,horizontalPosition:'center',verticalPosition:'top'});
            },
          erro=>{console.log(erro)}
            );
            this.api.GetDetallePagoCompra(id).subscribe(d => {
              this.dataPagos = new MatTableDataSource();
              this.exampleArray=d;
              this.dataPagos=this.exampleArray


              });
     });

  }


  openCantidad(enterAnimationDuration: string, exitAnimationDuration: string,id:number,id_producto:number,cantidad:number,
    precio:number,nombre:string,id_venta:number){
    let index=0;
    let total=0;
    const dialogo2=this.dialog.open(ModCantidadComponent, {width: 'auto',enterAnimationDuration,exitAnimationDuration,
    data: {clase:'modCantidad',producto:id,cantidad:cantidad,nombre:nombre},
    });
     dialogo2.afterClosed().subscribe(ux => {

      this.dataDetalle.forEach(element => {

       if(element.id==id){
        //if(ux.cantidad <= this.dataDetalle[index].cantidad) {

          if((ux.cantidad <= element.cantidad) || ux.cantidad<element.devuelto || ux.cantidad<=(element.cantidad-element.pendiente)) {
            console.log("ux",ux)
            console.log("element",Number(element.cantidad)-ux.cantidad);


            this.dataDetalle[index].devuelto=ux.cantidad;
           this.dataDetalle[index].pendiente=+(Number(element.cantidad)-Number(ux.cantidad));
           this.dataDetalle[index].subtotal=ux.cantidad*element.precio;
          this.devolucion+=element.pendiente*element.precio;
           this._snackBar.open('Cantidad actualizada','OK',{duration:5000,horizontalPosition:'center',verticalPosition:'top'});
          }else{

          this._snackBar.open('Error en la cantidad ingresada','OK',{duration:5000,horizontalPosition:'center',verticalPosition:'bottom'});
          }

        }
       index++;
      });


     });

  }

  openEntrega(enterAnimationDuration: string, exitAnimationDuration: string){
    console.log(this.dataDetalle)
    const dialogo2=this.dialog.open(EntregaFinalComponent, {width: 'auto',enterAnimationDuration,exitAnimationDuration,
    data: this.dataDetalle,
    });
     dialogo2.afterClosed().subscribe(ux => {
      console.log("len",ux);

    });
  }



  cargaSucursales() {
    this.api.getApiTabla('/sucursales').subscribe(x => {
      this.sucursales = x;
      },
      error => {
        console.log('Error de conexion de datatable!' + error);
      });
  }

  getProveedor(): void {
    this.api.getApi('proveedores').subscribe(data => {
      if(data) {
        this.dataProveedores = data;
      }
    } );
  }

  cancelar() {
    this.dialog.closeAll();

  }

  save(d){
  console.log(d);
    this.api.observacioncompra(d).subscribe(
      data=>{
        this._snackBar.open(data['messaje'],'OK',{duration:5000,horizontalPosition:'center',verticalPosition:'top'});
           },
      erro=>{console.log(erro)}
    );

}

}

