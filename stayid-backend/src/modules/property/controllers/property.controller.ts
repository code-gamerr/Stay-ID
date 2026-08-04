import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { CreatePropertyDto } from '../dto/create-property.dto';
import { CreateRoomDto } from '../dto/create-room.dto';
import { UpdatePropertyDto } from '../dto/update-property.dto';
import { UpdateRoomDto } from '../dto/update-room.dto';
import { UpsertPropertyAmenitiesDto } from '../dto/upsert-property-amenities.dto';
import { PropertyService } from '../services/property.service';
import { OccupancyService } from '../services/occupancy.service';

@Controller('properties')
export class PropertyController {
  constructor(
    private readonly properties: PropertyService,
    private readonly occupancy: OccupancyService,
  ) {}

  @Get()
  @Permissions('property:manage')
  list(@CurrentUser() user: AuthUser) {
    return this.properties.list(user);
  }

  @Post()
  @Permissions('property:manage')
  create(@Body() dto: CreatePropertyDto, @CurrentUser() user: AuthUser) {
    return this.properties.create(dto, user);
  }

  @Patch(':propertyId')
  @Permissions('property:manage')
  update(
    @Param('propertyId') propertyId: string,
    @Body() dto: UpdatePropertyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.updateProperty(propertyId, dto, user);
  }

  @Get(':propertyId/rooms')
  @Permissions('property:manage')
  rooms(
    @Param('propertyId') propertyId: string,
    @Query('checkinUserId') checkinUserId: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.listRooms(propertyId, user, checkinUserId);
  }

  @Post(':propertyId/rooms')
  @Permissions('property:manage')
  async addRoom(
    @Param('propertyId') propertyId: string,
    @Body() dto: CreateRoomDto,
    @CurrentUser() user: AuthUser,
  ) {
    await this.properties.assertPropertyAccess(propertyId, user);
    return this.properties.addRoom(propertyId, dto);
  }

  @Patch(':propertyId/rooms/:roomId')
  @Permissions('property:manage')
  updateRoom(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @Body() dto: UpdateRoomDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.updateRoom(propertyId, roomId, dto, user);
  }

  @Delete(':propertyId/rooms/:roomId')
  @Permissions('property:manage')
  archiveRoom(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.archiveRoom(propertyId, roomId, user);
  }

  @Get(':propertyId/occupancy-summary')
  @Permissions('property:manage')
  async occupancySummary(@Param('propertyId') propertyId: string, @CurrentUser() user: AuthUser) {
    await this.properties.assertPropertyAccess(propertyId, user);
    return this.occupancy.summary(propertyId);
  }

  @Get('amenities/catalog')
  @Permissions('property:manage')
  amenitiesCatalog() {
    return this.properties.amenitiesCatalog();
  }

  @Get(':propertyId/amenities')
  @Permissions('property:manage')
  listAmenities(@Param('propertyId') propertyId: string, @CurrentUser() user: AuthUser) {
    return this.properties.listAmenities(propertyId, user);
  }

  @Patch(':propertyId/amenities')
  @Permissions('property:manage')
  upsertAmenities(
    @Param('propertyId') propertyId: string,
    @Body() dto: UpsertPropertyAmenitiesDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.upsertAmenities(propertyId, dto, user);
  }

  @Get(':propertyId/rooms/:roomId/beds')
  @Permissions('property:manage')
  beds(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.listBeds(propertyId, roomId, user);
  }

  @Post(':propertyId/rooms/:roomId/beds')
  @Permissions('property:manage')
  addBed(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @Body() body: { bedLabel: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.addBed(propertyId, roomId, body.bedLabel, user);
  }

  @Patch(':propertyId/rooms/:roomId/beds/:bedId')
  @Permissions('property:manage')
  updateBedStatus(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @Param('bedId') bedId: string,
    @Body() body: { status: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.updateBedStatus(propertyId, roomId, bedId, body.status, user);
  }

  @Delete(':propertyId/rooms/:roomId/beds/:bedId')
  @Permissions('property:manage')
  deleteBed(
    @Param('propertyId') propertyId: string,
    @Param('roomId') roomId: string,
    @Param('bedId') bedId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.properties.deleteBed(propertyId, roomId, bedId, user);
  }

  @Delete(':propertyId')
  @Permissions('property:manage')
  deleteProperty(@Param('propertyId') propertyId: string, @CurrentUser() user: AuthUser) {
    return this.properties.deleteProperty(propertyId, user);
  }

  @Get(':propertyId/rooms-detailed')
  @Permissions('property:manage')
  roomsDetailed(@Param('propertyId') propertyId: string, @CurrentUser() user: AuthUser) {
    return this.properties.roomsDetailed(propertyId, user);
  }

  @Get(':propertyId/occupancy-detail')
  @Permissions('property:manage')
  async occupancyDetail(@Param('propertyId') propertyId: string, @CurrentUser() user: AuthUser) {
    await this.properties.assertPropertyAccess(propertyId, user);
    return this.occupancy.detail(propertyId);
  }
}
